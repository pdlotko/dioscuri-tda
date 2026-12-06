"""Galton catalogue generator and binomial experiments; Python 3.9+, stdlib only.

The website's probability parameter is an integer percent. ``bins = rows + 1``.
Browser runs use Math.random(); Python runs use random.Random(seed). Their sample
counts are not identical, but both use independent Bernoulli decisions per row.
"""
from __future__ import annotations

import argparse
import copy
import csv
import json
import math
from pathlib import Path
import random
import re

LIMITS = {"bins": (2, 61), "probability": (0, 100), "rate": (1, 300), "total": (1, 100000)}
DEFAULTS = {"bins": 21, "probability": 50, "rate": 40, "total": 2500}


def parameters(raw: dict, complete: bool = True) -> dict:
    if not isinstance(raw, dict):
        raise ValueError("Parametry muszą być obiektem JSON.")
    if set(raw) - set(LIMITS):
        raise ValueError("Nieznane nazwy parametrów.")
    result = {}
    for key, (low, high) in LIMITS.items():
        if key not in raw and not complete:
            continue
        value = raw.get(key)
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value != int(value) or not low <= value <= high:
            raise ValueError(f"{key}: wymagana liczba całkowita od {low} do {high}.")
        result[key] = int(value)
    if not result:
        raise ValueError("Puste parametry.")
    return result


def validate_catalogue(raw: dict) -> dict:
    if not isinstance(raw, dict) or raw.get("schemaVersion") != 1 or isinstance(raw.get("schemaVersion"), bool) or raw.get("kind") != "galton-catalogue":
        raise ValueError("To nie jest katalog Galtona w wersji 1.")
    result = copy.deepcopy(raw)
    result["defaults"] = parameters(raw.get("defaults"))
    presets = result.get("presets")
    if not isinstance(presets, list) or not 1 <= len(presets) <= 100:
        raise ValueError("Katalog musi mieć od 1 do 100 przykładów.")
    ids = set()
    for preset in presets:
        if not isinstance(preset, dict) or not isinstance(preset.get("id"), str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,47}", preset["id"]) or preset["id"] in ids:
            raise ValueError("Niepoprawne lub powtórzone id przykładu.")
        ids.add(preset["id"])
        name = preset.get("name")
        if not isinstance(name, dict) or not all(isinstance(name.get(lang), str) and name[lang].strip() and len(name[lang]) <= 120 for lang in ("pl", "en")):
            raise ValueError("Przykład potrzebuje nazw name.pl i name.en (maks. 120 znaków).")
        preset["parameters"] = parameters(preset.get("parameters"), complete=False)
    return result


def load_catalogue(path: str | Path) -> dict:
    path = Path(path)
    if path.stat().st_size > 1000000:
        raise ValueError("Katalog przekracza 1 MB.")
    return validate_catalogue(json.loads(path.read_text(encoding="utf-8")))


def write_json(path: str | Path, data: object) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    return path


def save_catalogue(path: str | Path, data: dict) -> Path:
    data = validate_catalogue(data)
    if len((json.dumps(data, ensure_ascii=False, indent=2)+"\n").encode("utf-8")) > 1000000:
        raise ValueError("Katalog przekracza 1 MB.")
    return write_json(path, data)


def make_catalogue(rows: int = 20, probabilities=(0, 10, 50, 80, 95, 100), total: int = 5000, rate: int = 40) -> dict:
    """Probability arguments use integer percentages, matching the website."""
    if isinstance(rows, bool) or not isinstance(rows, int) or not 1 <= rows <= 60:
        raise ValueError("Liczba rzędów musi należeć do 1..60.")
    defaults = parameters({"bins": rows + 1, "probability": 50, "rate": rate, "total": total})
    presets = []
    for probability in probabilities:
        setting = parameters({**defaults, "probability": probability})
        presets.append({"id": f"rows-{rows}-p-{probability}", "name": {"pl": f"{rows} rzędów · p = {probability}%", "en": f"{rows} rows · p = {probability}%"}, "parameters": setting})
    return validate_catalogue({"schemaVersion": 1, "kind": "galton-catalogue", "defaults": defaults, "presets": presets})


def binomial_pmf(rows: int, probability: float) -> list[float]:
    """Exact binomial formula evaluated in floating point; probability is 0..1."""
    if isinstance(rows, bool) or not isinstance(rows, int) or not 1 <= rows <= 60:
        raise ValueError("Liczba rzędów musi należeć do 1..60.")
    if isinstance(probability, bool) or not isinstance(probability, (int, float)) or not math.isfinite(probability) or not 0 <= probability <= 1:
        raise ValueError("Prawdopodobieństwo musi należeć do 0..1.")
    weights = [math.comb(rows, k) * probability**k * (1 - probability)**(rows-k) for k in range(rows+1)]
    total = math.fsum(weights)
    return [weight / total for weight in weights]


def simulate(settings: dict, seed: int = 2026) -> dict:
    settings = parameters(settings)
    if isinstance(seed, bool) or not isinstance(seed, int):
        raise ValueError("Seed musi być liczbą całkowitą.")
    rows = settings["bins"] - 1
    probability = settings["probability"] / 100
    rng = random.Random(seed)
    counts = [0] * settings["bins"]
    for _ in range(settings["total"]):
        counts[sum(rng.random() < probability for _ in range(rows))] += 1
    mean = sum(k*count for k, count in enumerate(counts)) / settings["total"]
    variance = sum(count*(k-mean)**2 for k, count in enumerate(counts)) / settings["total"]
    third = sum(count*(k-mean)**3 for k, count in enumerate(counts)) / settings["total"]
    p_hat = mean/rows
    sd = math.sqrt(rows*probability*(1-probability))
    fitted_sd = math.sqrt(rows*p_hat*(1-p_hat))
    return {"settings": settings, "seed": seed, "rng": "Python random.Random", "counts": counts,
            "probabilities": binomial_pmf(rows, probability), "fittedProbabilities": binomial_pmf(rows, p_hat),
            "theory": {"mean": rows*probability, "variance": sd**2, "skewness": (1-2*probability)/sd if sd else None},
            "empirical": {"mean": mean, "variance": variance, "skewness": third/variance**1.5 if variance else None},
            "fit": {"pHat": p_hat, "mean": mean, "variance": fitted_sd**2, "skewness": (1-2*p_hat)/fitted_sd if fitted_sd else None}}


def export_csv(path: str | Path, experiment: dict) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    total = experiment["settings"]["total"]
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["bin_k", "observed_count", "configured_probability", "configured_expected_count", "fitted_probability", "fitted_expected_count"])
        for k, count in enumerate(experiment["counts"]):
            probability = experiment["probabilities"][k]
            fitted = experiment["fittedProbabilities"][k]
            writer.writerow([k, count, probability, total*probability, fitted, total*fitted])
    return path


def self_check() -> None:
    for rows in (1, 4, 20, 60):
        for probability in (0, .01, .5, .95, 1):
            pmf = binomial_pmf(rows, probability)
            assert abs(sum(pmf)-1) < 1e-12
            assert abs(sum(k*v for k,v in enumerate(pmf))-rows*probability) < 1e-10
    settings = {**DEFAULTS, "total": 200}
    assert simulate(settings, 72) == simulate(settings, 72)
    assert sum(simulate(settings, 72)["counts"]) == 200
    validate_catalogue(make_catalogue())
    print("Galton: PMF, moments, seed and catalogue checks passed.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--validate", type=Path, help="Sprawdź istniejący katalog JSON.")
    parser.add_argument("--self-check", action="store_true")
    parser.add_argument("--rows", type=int, default=20)
    parser.add_argument("--probabilities", type=int, nargs="+", default=[0,10,50,80,95,100], help="Procenty całkowite 0..100.")
    parser.add_argument("--total", type=int, default=5000)
    parser.add_argument("--rate", type=int, default=40)
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--output", type=Path, default=Path("generated"))
    args = parser.parse_args()
    if args.self_check:
        self_check()
        return
    if args.validate:
        catalogue = load_catalogue(args.validate)
        print(f"Poprawny katalog: {len(catalogue['presets'])} przykładów.")
        return
    catalogue = make_catalogue(args.rows, args.probabilities, args.total, args.rate)
    save_catalogue(args.output/"Galton.config.json", catalogue)
    summaries = []
    for index, preset in enumerate(catalogue["presets"]):
        experiment = simulate({**catalogue["defaults"], **preset["parameters"]}, args.seed+index)
        export_csv(args.output/(preset["id"]+".csv"), experiment)
        summaries.append({"id": preset["id"], **experiment})
    write_json(args.output/"experiments.json", summaries)
    print(f"Zapisano katalog i wyniki w {args.output.resolve()}")


if __name__ == "__main__":
    main()
