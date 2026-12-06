"""Export numbered TSP print cards; Python 3.10+, standard library only.

Reference routes use point centres measured on the 320 mm print template.
Physical string lengths come exclusively from the measurement CSV and are
never filled from geometric distances or the original four-card ODG.
"""
from __future__ import annotations

import argparse
import copy
import csv
from decimal import Decimal, InvalidOperation
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile

HERE = Path(__file__).resolve().parent
TSP_DIR = HERE.parent
sys.path.insert(0, str(TSP_DIR))
from tsp_generator import load_catalogue, solve_exact  # noqa: E402

MODEL = "print-template-320mm-centres"
CSV_FIELDS = ("number", "code", "challengeId", "titlePL", "start", "end", "cordLengthCm")
NOTES = {
    "pl": (
        "Długości sznurków w centymetrach należy zmierzyć i ustalić na docelowej "
        "makiecie. Puste pole CSV oznacza null — długość jeszcze nieustalona. "
        "Nie przenosimy długości ze starego ODG. Trasy referencyjne są "
        "optymalne dla prostych odcinków między środkami punktów wzornika PDF "
        "320 × 320 mm, z dokładnością arytmetyki zmiennoprzecinkowej. "
        "referenceRouteLengthUnits podaje milimetry, a referenceRouteLengthCm "
        "centymetry; to długości geometryczne, bez owijania kołków, mocowań "
        "i zapasu. Nie są gotową długością sznurka do cięcia. Geometria "
        "wydruku nie zmienia współrzędnych gry internetowej. Tytuły i poziomy trudności "
        "pochodzą z gry cyfrowej; fizyczna trudność zależy od ustalonego "
        "limitu sznurka. Na wydruku można zastąpić tytuł samym numerem karty."
    ),
    "en": (
        "Measure and set string lengths in centimetres on the intended physical "
        "board. An empty CSV cell means null — the length has not been set. "
        "Lengths from the old ODG are not imported. Reference routes are "
        "optimal for straight segments between point centres on the "
        "320 × 320 mm PDF template, up to floating-point precision. "
        "referenceRouteLengthUnits gives millimetres and referenceRouteLengthCm "
        "gives centimetres; these geometric lengths exclude wrapping around "
        "pegs, attachments and spare string. They are not cord-cut lengths. "
        "Print geometry does not change the online game's coordinates. "
        "Titles and difficulty levels come from the "
        "digital game; physical difficulty depends on the chosen string limit. "
        "Printed cards may use their number instead of the catalogue title."
    ),
}

# The original ODG omits the already named start/finish from map1's city list
# and spells Łódź as Łódz in one place. These are the normalized task sets.
LEGACY_TASKS = {
    "map1": (
        "Warszawa", "Warszawa",
        "Warszawa|Białystok|Gdańsk|Katowice|Kraków|Koszalin|Lublin|Łódź|Olsztyn|Poznań|Rzeszów|Szczecin|Wrocław|Zielona Góra",
    ),
    "map2": (
        "Białystok", "Wrocław",
        "Białystok|Gdańsk|Kraków|Koszalin|Lublin|Łódź|Opole|Olsztyn|Poznań|Rzeszów|Szczecin|Warszawa|Wrocław|Zielona Góra",
    ),
    "map3": (
        "Łódź", "Rzeszów",
        "Białystok|Gdańsk|Katowice|Lublin|Łódź|Olsztyn|Poznań|Rzeszów|Warszawa|Wrocław",
    ),
    "map4": (
        "Gdańsk", "Gdańsk",
        "Białystok|Gdańsk|Katowice|Lublin|Olsztyn|Poznań|Rzeszów|Szczecin|Warszawa",
    ),
}


def card_identity(challenge):
    """Map mapN to TSP-NN; array reordering never changes a card's code."""
    match = re.fullmatch(r"map([1-9][0-9]*)", challenge["id"])
    if not match:
        raise ValueError(f"Do druku użyj stałego identyfikatora mapN: {challenge['id']}")
    number = int(match.group(1))
    return number, f"TSP-{number:02d}"


def ordered_challenges(catalogue):
    challenges = sorted(catalogue["challenges"], key=lambda c: card_identity(c)[0])
    by_id = {c["id"]: c for c in challenges}
    required = {f"map{i}" for i in range(1, 17)}
    missing = required - by_id.keys()
    if missing:
        raise ValueError("Nie usuwaj istniejących numerów kart: " + ", ".join(sorted(missing)))
    for key, (start, end, names) in LEGACY_TASKS.items():
        challenge = by_id[key]
        if (challenge["start"], challenge["end"]) != (start, end) or set(challenge["cities"]) != set(names.split("|")):
            raise ValueError(f"{key}: miasta/start/meta nie zgadzają się z oryginalnym ODG")
    return challenges


def load_print_geometry(path, catalogue):
    """Keep the physical template independent of the web game's geometry."""
    if path.stat().st_size > 2 * 1024 * 1024:
        raise ValueError("Geometria wzornika przekracza 2 MB")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or type(data.get("version")) is not int or data["version"] != 1 or data.get("units") != "mm":
        raise ValueError("Geometria wymaga version=1 oraz units=mm")
    if data.get("pageWidthMm", 320) != 320 or data.get("pageHeightMm", 320) != 320:
        raise ValueError("Ten model wymaga wzornika 320 × 320 mm")
    cities = data.get("cities")
    if not isinstance(cities, list) or not 3 <= len(cities) <= 50:
        raise ValueError("Wzornik wymaga 3–50 punktów")
    names, positions = set(), set()
    for city in cities:
        if not isinstance(city, dict):
            raise ValueError("Punkt wzornika musi być obiektem")
        name, x, y = city.get("name"), city.get("x"), city.get("y")
        if not isinstance(name, str) or not name.strip() or len(name) > 80 or name in names:
            raise ValueError("Nazwy punktów wzornika muszą być niepuste i unikalne")
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or not 0 <= v <= 320 for v in (x, y)):
            raise ValueError("Współrzędne wzornika muszą należeć do 0…320 mm")
        if (x, y) in positions:
            raise ValueError("Punkty wzornika muszą mieć różne położenia")
        names.add(name)
        positions.add((x, y))
    required = {name for challenge in catalogue["challenges"] for name in challenge["cities"]}
    if required - names:
        raise ValueError("We wzorniku brakuje miast: " + ", ".join(sorted(required - names)))
    outline = data.get("outline")
    if not isinstance(outline, str) or not outline.strip() or len(outline) > 100000 or re.search(r"[^MmLlZz0-9eE+.,\s-]", outline):
        raise ValueError("Obrys wzornika wymaga ścieżki SVG M/L/Z")
    pdf = data.get("referencePdf")
    if not isinstance(pdf, str) or not pdf.endswith(".pdf") or Path(pdf).name != pdf:
        raise ValueError("referencePdf musi być nazwą pliku PDF w katalogu board")
    tolerance = data.get("estimatedCoordinateToleranceMm")
    if isinstance(tolerance, bool) or not isinstance(tolerance, (int, float)) or not math.isfinite(tolerance) or tolerance < 0:
        raise ValueError("Podaj nieujemną tolerancję odczytu współrzędnych w mm")
    return data


def parse_length(value, code):
    """Blank is unknown; otherwise require a positive finite decimal in cm."""
    raw = value.strip()
    if not raw:
        return None
    if not re.fullmatch(r"(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)", raw):
        raise ValueError(f"{code}: podaj dodatnią długość w cm, bez jednostki, lub zostaw puste pole")
    try:
        decimal = Decimal(raw.replace(",", "."))
        length = float(decimal)
    except (InvalidOperation, OverflowError, ValueError) as error:
        raise ValueError(f"{code}: nieprawidłowa długość") from error
    if not decimal.is_finite() or decimal <= 0 or not math.isfinite(length) or length <= 0:
        raise ValueError(f"{code}: długość musi być dodatnią, skończoną liczbą")
    return length


def template_rows(challenges):
    for challenge in challenges:
        number, code = card_identity(challenge)
        yield {
            "number": str(number),
            "code": code,
            "challengeId": challenge["id"],
            "titlePL": challenge["titlePL"],
            "start": challenge["start"],
            "end": challenge["end"],
            "cordLengthCm": "",
        }


def write_template(challenges, target):
    """Create a blank template without overwriting existing measurements."""
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS, delimiter=";", lineterminator="\n")
        writer.writeheader()
        writer.writerows(template_rows(challenges))


def read_lengths(challenges, source):
    expected = {row["code"]: row for row in template_rows(challenges)}
    result = {}
    with source.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle, delimiter=";")
        if reader.fieldnames != list(CSV_FIELDS):
            raise ValueError("CSV wymaga separatora średnikowego i kolumn: " + ";".join(CSV_FIELDS))
        for line, row in enumerate(reader, 2):
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"CSV, wiersz {line}: nieprawidłowa liczba kolumn")
            row = {key: value.strip() for key, value in row.items()}
            code = row["code"]
            if code not in expected:
                raise ValueError(f"CSV, wiersz {line}: nieznany kod karty {code!r}")
            if code in result:
                raise ValueError(f"CSV, wiersz {line}: powtórzony kod {code}")
            for field in CSV_FIELDS[:-1]:
                if row[field] != expected[code][field]:
                    raise ValueError(f"{code}: pole {field} nie zgadza się z katalogiem; edytuj tylko cordLengthCm")
            result[code] = parse_length(row["cordLengthCm"], code)
    missing = expected.keys() - result.keys()
    if missing:
        raise ValueError("CSV nie zawiera wszystkich kart: " + ", ".join(sorted(missing)))
    return result


def validate_reference_route(challenge, route, length, city_by_name):
    if not isinstance(route, list) or not route or route[0] != challenge["start"] or route[-1] != challenge["end"]:
        raise ValueError(f"{challenge['id']}: nieprawidłowy start lub meta trasy referencyjnej")
    visits = route[:-1] if challenge["start"] == challenge["end"] else route
    if len(visits) != len(challenge["cities"]) or len(set(visits)) != len(visits) or set(visits) != set(challenge["cities"]):
        raise ValueError(f"{challenge['id']}: trasa nie odwiedza każdego wymaganego miasta dokładnie raz")
    # Separate summation uses math.dist / fsum instead of the solver's matrix.
    actual = math.fsum(
        math.dist((city_by_name[a]["x"], city_by_name[a]["y"]),
                  (city_by_name[b]["x"], city_by_name[b]["y"]))
        for a, b in zip(route, route[1:])
    )
    if not math.isfinite(length) or length <= 0 or not math.isclose(actual, length, rel_tol=1e-12, abs_tol=1e-9):
        raise ValueError(f"{challenge['id']}: błędna długość trasy referencyjnej")


def export_data(catalogue, catalogue_path, lengths, lengths_path, geometry, geometry_path):
    challenges = ordered_challenges(catalogue)
    city_by_name = {city["name"]: city for city in geometry["cities"]}
    cards = []
    for challenge in challenges:
        number, code = card_identity(challenge)
        points = [city_by_name[name] for name in challenge["cities"]]
        answer = solve_exact(points, challenge["cities"].index(challenge["start"]), challenge["cities"].index(challenge["end"]))
        route = [challenge["cities"][index] for index in answer["route"]]
        validate_reference_route(challenge, route, answer["length"], city_by_name)
        cards.append({
            "number": number,
            "code": code,
            "challengeId": challenge["id"],
            "title": {"pl": challenge["titlePL"], "en": challenge["titleEN"]},
            "difficulty": challenge["difficulty"],
            "start": challenge["start"],
            "end": challenge["end"],
            "cities": list(challenge["cities"]),
            "cordLengthCm": lengths[code],
            "referenceRoute": route,
            "referenceRouteLengthUnits": answer["length"],
            "referenceRouteLengthCm": answer["length"] / 10,
        })
    return {
        "version": 1,
        "source": {
            "catalogue": Path(os.path.relpath(catalogue_path, HERE)).as_posix(),
            "catalogueSha256": hashlib.sha256(catalogue_path.read_bytes()).hexdigest(),
            "geometry": Path(os.path.relpath(geometry_path, HERE)).as_posix(),
            "geometrySha256": hashlib.sha256(geometry_path.read_bytes()).hexdigest(),
            "generator": "export_print_data.py",
            "physicalLengths": lengths_path.name,
            "originalTaskSource": "tsp-game.odg (cards 1–4; cities and endpoints only)",
            "solver": "held-karp-exact",
            "distanceMetric": "euclidean",
            "distanceUnits": "mm",
        },
        "referenceRouteModel": MODEL,
        "referenceRouteLengthUnit": "mm",
        "note": copy.deepcopy(NOTES),
        "geometry": {
            "units": "mm",
            "pageWidthMm": 320,
            "pageHeightMm": 320,
            "cities": copy.deepcopy(geometry["cities"]),
            "outline": geometry["outline"],
            "referencePdf": geometry["referencePdf"],
            "estimatedCoordinateToleranceMm": geometry["estimatedCoordinateToleranceMm"],
            "outlineNote": geometry.get("outlineNote", "Schematic outline; use referencePdf as the mounting template."),
        },
        "cards": cards,
    }


def write_text(payload, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=target.parent, prefix=target.name + ".", suffix=".tmp", delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(payload)
        temporary.replace(target)
    finally:
        if temporary is not None and temporary.exists():
            temporary.unlink()


def write_json(data, target):
    write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n", target)


def write_reference_lengths(data, target):
    """A separate computed table; never use this as the measurement input."""
    buffer = io.StringIO(newline="")
    writer = csv.writer(buffer, delimiter=";", lineterminator="\n")
    writer.writerow(["code", "challengeId", "city_count", "geometric_cm"])
    for card in data["cards"]:
        writer.writerow([card["code"], card["challengeId"], len(card["cities"]), f"{card['referenceRouteLengthCm']:.1f}".replace(".", ",")])
    write_text("\ufeff" + buffer.getvalue(), target)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalogue", type=Path, default=TSP_DIR / "TSP.config.json")
    parser.add_argument("--geometry", type=Path, default=TSP_DIR / "board" / "TSP_mapa_geometria.json")
    parser.add_argument("--lengths", type=Path, default=HERE / "TSP_dlugosci_sznurkow.csv")
    parser.add_argument("--output", type=Path, default=HERE / "TSP_print.json")
    parser.add_argument("--reference-csv", type=Path, default=TSP_DIR / "board" / "TSP_dlugosci_referencyjne.csv")
    parser.add_argument("--write-template", type=Path, help="Utwórz pusty CSV i zakończ; istniejący plik nigdy nie jest nadpisywany")
    args = parser.parse_args(argv)
    try:
        catalogue = load_catalogue(args.catalogue)
        challenges = ordered_challenges(catalogue)
        if args.write_template is not None:
            write_template(challenges, args.write_template)
            print(f"Utworzono pusty CSV: {args.write_template}")
            return 0
        lengths = read_lengths(challenges, args.lengths)
        geometry = load_print_geometry(args.geometry, catalogue)
        inputs = {path.resolve() for path in (args.catalogue, args.geometry, args.lengths)}
        if args.output.resolve() in inputs or args.reference_csv.resolve() in inputs or args.output.resolve() == args.reference_csv.resolve():
            raise ValueError("Wyniki muszą mieć inne ścieżki niż pliki wejściowe i różnić się od siebie")
        data = export_data(catalogue, args.catalogue, lengths, args.lengths, geometry, args.geometry)
        write_json(data, args.output)
        write_reference_lengths(data, args.reference_csv)
        missing = sum(value is None for value in lengths.values())
        print(f"OK: {len(data['cards'])} kart; {missing} długości fizycznych do uzupełnienia. {args.output}")
        print(f"Geometryczne długości referencyjne (nie sznurki do cięcia): {args.reference_csv}")
        return 0
    except (ValueError, OSError, csv.Error) as error:
        parser.exit(2, f"Błąd: {error}\n")


if __name__ == "__main__":
    raise SystemExit(main())
