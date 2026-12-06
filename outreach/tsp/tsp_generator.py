"""TSP catalogue generator. Python 3.10+, standard library only.

Distances are Euclidean distances in the 760 x 680 drawing coordinates;
they are neither road distances nor kilometres. Held–Karp solves both
closed tours and paths with a fixed start and finish, up to 16 cities.
"""
from __future__ import annotations

import argparse
import copy
import html
import itertools
import json
import math
from pathlib import Path
import random
import re

HERE = Path(__file__).resolve().parent
MAX_BYTES = 2 * 1024 * 1024
MAX_N = 16
LEVELS = {"warmup": 40, "classic": 30, "hard": 10, "expert": 0}


def _number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)


def _text(value, label, maximum=160):
    if not isinstance(value, str) or not value.strip() or len(value) > maximum or re.search(r"[\x00-\x1f]", value):
        raise ValueError(f"{label}: nieprawidłowy tekst")


def validate_catalogue(raw):
    """Return a validated independent copy; never change the caller's data."""
    if not isinstance(raw, dict):
        raise ValueError("Katalog musi być obiektem JSON")
    if "version" in raw and (type(raw["version"]) is not int or raw["version"] != 1):
        raise ValueError("Nieobsługiwana wersja katalogu")
    cities, boards = raw.get("cities"), raw.get("challenges")
    if not isinstance(cities, list) or not 3 <= len(cities) <= 50:
        raise ValueError("Katalog wymaga 3–50 miast")
    if not isinstance(boards, list) or not 1 <= len(boards) <= 250:
        raise ValueError("Katalog wymaga 1–250 plansz")
    names, positions = set(), set()
    for city in cities:
        if not isinstance(city, dict):
            raise ValueError("Miasto musi być obiektem")
        _text(city.get("name"), "Nazwa miasta", 80)
        if city["name"] in names:
            raise ValueError("Powtórzona nazwa miasta")
        x, y = city.get("x"), city.get("y")
        if not _number(x) or not _number(y) or not 30 <= x <= 730 or not 30 <= y <= 650:
            raise ValueError("Współrzędne wymagają x=30…730, y=30…650")
        if (x, y) in positions:
            raise ValueError("Miasta muszą mieć różne położenia")
        names.add(city["name"])
        positions.add((x, y))
    ids = set()
    for board in boards:
        if not isinstance(board, dict):
            raise ValueError("Plansza musi być obiektem")
        key = board.get("id")
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", key) or key == "random" or key in ids:
            raise ValueError("Identyfikatory plansz muszą być unikalne; random jest zastrzeżone")
        selected = board.get("cities")
        if not isinstance(selected, list) or not 3 <= len(selected) <= MAX_N or any(not isinstance(n, str) for n in selected) or len(set(selected)) != len(selected) or not set(selected) <= names:
            raise ValueError("Plansza wymaga 3–16 różnych miast katalogu")
        if board.get("start") not in selected or board.get("end") not in selected:
            raise ValueError("Start i meta muszą należeć do planszy")
        if board.get("difficulty") not in LEVELS:
            raise ValueError("Nieznany poziom trudności")
        slack = board.get("defaultSlack")
        if not _number(slack) or not 0 <= slack <= 80 or slack % 5:
            raise ValueError("Zapas sznurka: 0…80%, wielokrotność 5%")
        for field in ("titlePL", "titleEN", "aimPL", "aimEN"):
            _text(board.get(field), field, 500 if field.startswith("aim") else 160)
        ids.add(key)
    outline = raw.get("outline")
    if not isinstance(outline, str) or len(outline) > 32000 or re.search(r"[^MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]", outline):
        raise ValueError("Nieprawidłowy obrys SVG")
    if raw.get("mapKind", "poland") not in ("poland", "custom"):
        raise ValueError("mapKind musi mieć wartość poland lub custom")
    if "name" in raw:
        if not isinstance(raw["name"], dict):
            raise ValueError("name musi zawierać wersje pl i en")
        for lang in ("pl", "en"):
            _text(raw["name"].get(lang), "Nazwa mapy")
    if "defaultChallenge" in raw and raw["defaultChallenge"] not in ids:
        raise ValueError("defaultChallenge musi wskazywać istniejącą planszę")
    result = copy.deepcopy(raw)
    result.update(version=1, mapKind=raw.get("mapKind", "poland"), defaultChallenge=raw.get("defaultChallenge", boards[0]["id"]))
    # Reject NaN/Infinity even in optional user metadata.
    if len(json.dumps(result, ensure_ascii=False, allow_nan=False).encode("utf-8")) > MAX_BYTES:
        raise ValueError("Katalog przekracza 2 MB")
    return result


def load_catalogue(path=HERE / "TSP.config.json"):
    raw = Path(path).read_bytes()
    if len(raw) > MAX_BYTES:
        raise ValueError("Katalog przekracza 2 MB")
    return validate_catalogue(json.loads(raw))


def save_catalogue(catalogue, path):
    data = validate_catalogue(catalogue)
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
    if len(text.encode("utf-8")) > MAX_BYTES:
        raise ValueError("Sformatowany katalog przekracza 2 MB")
    target.write_text(text, encoding="utf-8")
    return target


def distance_matrix(points):
    if not isinstance(points, list) or not 1 <= len(points) <= MAX_N:
        raise ValueError("Solver obsługuje 1–16 punktów")
    for p in points:
        if not isinstance(p, dict) or not _number(p.get("x")) or not _number(p.get("y")):
            raise ValueError("Punkt wymaga skończonych współrzędnych x, y")
    return [[math.hypot(a["x"] - b["x"], a["y"] - b["y"]) for b in points] for a in points]


def solve_exact(points, start=0, end=0):
    """Held–Karp, O(n² 2ⁿ). A closed tour repeats start at the end."""
    matrix = distance_matrix(points)
    n = len(points)
    if type(start) is not int or type(end) is not int or not 0 <= start < n or not 0 <= end < n:
        raise ValueError("Nieprawidłowy start lub meta")
    nodes = [i for i in range(n) if i != start and (start == end or i != end)]
    if not nodes:
        return {"route": [start, end], "length": matrix[start][end], "method": "held-karp-exact"}
    m = len(nodes)
    dp, previous = {}, {}
    for j, node in enumerate(nodes):
        dp[(1 << j, j)] = matrix[start][node]
        previous[(1 << j, j)] = -1
    for mask in range(1, 1 << m):
        for last in range(m):
            if not mask & (1 << last):
                continue
            old = dp.get((mask, last), math.inf)
            if not math.isfinite(old):
                continue
            for nxt in range(m):
                if mask & (1 << nxt):
                    continue
                key = (mask | (1 << nxt), nxt)
                candidate = old + matrix[nodes[last]][nodes[nxt]]
                if candidate < dp.get(key, math.inf):
                    dp[key] = candidate
                    previous[key] = last
    full = (1 << m) - 1
    tail = min(range(m), key=lambda k: dp[(full, k)] + matrix[nodes[k]][end])
    mask, reverse = full, []
    while tail != -1:
        reverse.append(nodes[tail])
        pred = previous[(mask, tail)]
        mask ^= 1 << tail
        tail = pred
    route = [start, *reversed(reverse), end]
    return {"route": route, "length": sum(matrix[a][b] for a, b in zip(route, route[1:])), "method": "held-karp-exact"}


def solve_board(catalogue, board_id):
    data = validate_catalogue(catalogue)
    board = next((c for c in data["challenges"] if c["id"] == board_id), None)
    if board is None:
        raise ValueError("Brak planszy: " + board_id)
    city_by_name = {p["name"]: p for p in data["cities"]}
    selected = [city_by_name[name] for name in board["cities"]]
    answer = solve_exact(selected, board["cities"].index(board["start"]), board["cities"].index(board["end"]))
    answer["route"] = [board["cities"][i] for i in answer["route"]]
    return answer


def generate_catalogue(base=None, *, count=8, seed=2026, min_cities=5, max_cities=12, mode="mixed", difficulty="auto", keep_existing=False):
    """Generate playable boards from a validated city pool without changing base.

    New IDs use seed + sequence. keep_existing=True appends to the catalogue.
    Repeated calls with the same base and parameters produce identical output.
    """
    data = load_catalogue() if base is None else validate_catalogue(base)
    if type(count) is not int or not 1 <= count <= 100:
        raise ValueError("count musi należeć do 1…100")
    if type(seed) is not int or not 0 <= seed <= 2**32 - 1:
        raise ValueError("seed musi należeć do 0…2^32−1")
    if type(min_cities) is not int or type(max_cities) is not int or not 3 <= min_cities <= max_cities <= min(MAX_N, len(data["cities"])):
        raise ValueError("Zakres miast: 3…min(16, liczba miast w katalogu)")
    if mode not in ("cycle", "path", "mixed") or difficulty not in (*LEVELS, "auto"):
        raise ValueError("Nieprawidłowy mode lub difficulty")
    rng = random.Random(seed)
    boards = copy.deepcopy(data["challenges"]) if keep_existing else []
    used_ids = {b["id"] for b in boards}
    for i in range(count):
        size = rng.randint(min_cities, max_cities)
        names = rng.sample([p["name"] for p in data["cities"]], size)
        cycle = mode == "cycle" or (mode == "mixed" and i % 2 == 0)
        level = difficulty if difficulty != "auto" else "warmup" if size <= 7 else "classic" if size <= 10 else "hard" if size <= 13 else "expert"
        number = i + 1
        key = f"gen_{seed}_{number:03d}"
        while key in used_ids:
            number += 1
            key = f"gen_{seed}_{number:03d}"
        used_ids.add(key)
        boards.append({"id": key, "cities": names, "start": names[0], "end": names[0] if cycle else names[-1], "difficulty": level, "defaultSlack": LEVELS[level],
                       "titlePL": f"{'Pętla' if cycle else 'Trasa'} {i+1}: {size} miast", "titleEN": f"{'Loop' if cycle else 'Route'} {i+1}: {size} cities",
                       "aimPL": "Odwiedź wszystkie podświetlone miasta i " + ("wróć na start." if cycle else "zakończ w wyznaczonej mecie."),
                       "aimEN": "Visit all highlighted cities and " + ("return to the start." if cycle else "reach the fixed finish.")})
    data.update(challenges=boards, defaultChallenge=boards[0]["id"], generator={"name": "tsp_generator.py", "seed": seed, "mode": mode})
    return validate_catalogue(data)


def make_point_catalogue(*, count=10, seed=2026, layout="random"):
    """Create a complete custom map with one closed and one open route."""
    if type(count) is not int or not 3 <= count <= 16 or type(seed) is not int or not 0 <= seed <= 2**32-1 or layout not in ("random", "circle"):
        raise ValueError("count=3…16, seed=0…2^32−1, layout=random/circle")
    rng = random.Random(seed)
    points = []
    for i in range(count):
        if layout == "circle":
            angle = 2 * math.pi * i / count
            x, y = 380 + 230 * math.cos(angle), 340 + 230 * math.sin(angle)
        else:
            for _ in range(10000):
                x, y = rng.uniform(100, 660), rng.uniform(110, 580)
                if all(math.hypot(x-p["x"], y-p["y"]) >= 45 for p in points):
                    break
            else:
                raise ValueError("Nie udało się rozmieścić punktów")
        points.append({"name": f"P{i+1:02d}", "x": round(x, 2), "y": round(y, 2)})
    names = [p["name"] for p in points]
    base = {"version": 1, "mapKind": "custom", "name": {"pl": "Własne punkty na sznurku", "en": "Your points on a string"}, "outline": "M 50,80 L 710,80 L 710,630 L 50,630 Z", "cities": points,
            "challenges": [{"id":"initial", "cities":names, "start":names[0], "end":names[0], "difficulty":"classic", "defaultSlack":30, "titlePL":"Pierwsza pętla", "titleEN":"First loop", "aimPL":"Odwiedź wszystkie punkty i wróć na start.", "aimEN":"Visit every point and return to the start."}]}
    return generate_catalogue(base, count=2, seed=seed, min_cities=count, max_cities=count, mode="mixed")


def svg_board(catalogue, board_id, *, solution=False):
    """Standalone SVG for printing; optional exact answer, no extra packages."""
    data = validate_catalogue(catalogue)
    board = next(b for b in data["challenges"] if b["id"] == board_id)
    points = {p["name"]: p for p in data["cities"]}
    elements = ['<svg xmlns="http://www.w3.org/2000/svg" width="760" height="720" viewBox="0 0 760 720">', '<rect width="760" height="720" fill="white"/>', f'<title>{html.escape(board["titlePL"])}</title>', f'<path d="{html.escape(data["outline"], quote=True)}" fill="#f2f7f8" stroke="#b2c7d0"/>']
    if solution:
        answer = solve_board(data, board_id)
        route = ' '.join(f'{points[n]["x"]},{points[n]["y"]}' for n in answer["route"])
        elements.append(f'<polyline points="{route}" fill="none" stroke="#c65d2e" stroke-width="3"/>')
        elements.append(f'<text x="30" y="700" font-family="sans-serif" font-size="16">Optimum: {answer["length"]:.4f} j.</text>')
    for name in board["cities"]:
        p = points[name]
        color = "#e2a62f" if name == board["start"] else "#8c65c5" if name == board["end"] else "#168176"
        elements.extend([f'<circle cx="{p["x"]}" cy="{p["y"]}" r="7" fill="{color}"/>', f'<text x="{p["x"]+10}" y="{p["y"]-10}" font-family="sans-serif" font-size="14">{html.escape(name)}</text>'])
    elements.append('</svg>')
    return '\n'.join(elements) + '\n'


def self_check():
    square = [{"x":0,"y":0},{"x":1,"y":0},{"x":1,"y":1},{"x":0,"y":1}]
    assert math.isclose(solve_exact(square)["length"], 4)
    assert math.isclose(solve_exact(square, 0, 3)["length"], 3)
    rng = random.Random(12)
    checks = 2
    for n in range(3, 9):
        points = [{"x":rng.random(),"y":rng.random()} for _ in range(n)]
        matrix = distance_matrix(points)
        for end in (0, n-1):
            interior = [i for i in range(n) if i != 0 and (end == 0 or i != end)]
            brute = min(sum(matrix[a][b] for a,b in zip(route,route[1:])) for middle in itertools.permutations(interior) for route in [[0,*middle,end]])
            assert math.isclose(solve_exact(points,0,end)["length"], brute, rel_tol=1e-12)
            checks += 1
    assert generate_catalogue(seed=4) == generate_catalogue(seed=4)
    validate_catalogue(make_point_catalogue())
    return checks + 2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", type=Path, default=HERE/"TSP.config.json")
    parser.add_argument("--output", type=Path, default=Path("generated/TSP.config.json"))
    parser.add_argument("--count", type=int, default=8)
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--min-cities", type=int, default=5)
    parser.add_argument("--max-cities", type=int, default=12)
    parser.add_argument("--mode", choices=("cycle","path","mixed"), default="mixed")
    parser.add_argument("--difficulty", choices=(*LEVELS,"auto"), default="auto")
    parser.add_argument("--append", action="store_true", help="Zachowaj istniejące plansze")
    parser.add_argument("--validate", type=Path, help="Sprawdź katalog bez generowania")
    parser.add_argument("--self-check", action="store_true")
    args = parser.parse_args()
    if args.self_check:
        print(f"OK: {self_check()} sprawdzeń")
    elif args.validate:
        print(f"OK: {len(load_catalogue(args.validate)['challenges'])} plansz")
    else:
        data = generate_catalogue(load_catalogue(args.base), count=args.count, seed=args.seed, min_cities=args.min_cities, max_cities=args.max_cities, mode=args.mode, difficulty=args.difficulty, keep_existing=args.append)
        print(save_catalogue(data, args.output))


if __name__ == "__main__":
    main()
