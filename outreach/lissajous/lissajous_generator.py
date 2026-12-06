"""Lissajous catalogues, settings, curves and SVG; Python 3.9+, stdlib only.

u is elapsed X periods. Both damping coefficients are measured per X period.
Frequencies describe observed oscillations. Parameters match the website model.
"""
from __future__ import annotations

import argparse
import copy
import csv
import html
import json
import math
from pathlib import Path
import re

MODEL = "two-damped-orthogonal-oscillators-v1"
DEFAULTS = {"freqX": 2, "freqY": 3, "phaseXDeg": 0, "phaseYDeg": 35,
            "amplitudeX": 1, "amplitudeY": .9, "decayX": .02, "decayY": .02,
            "cycles": 36, "color": "#244e86", "penWidth": 1.4}
BOUNDS = {"freqX": (.25,12), "freqY": (.25,12), "amplitudeX": (0,1), "amplitudeY": (0,1),
          "decayX": (0,1), "decayY": (0,1), "cycles": (.01,80), "penWidth": (.3,8)}
MAX_POINTS = 120000
SAMPLES_PER_CYCLE = 128


def finite_number(value, name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int,float)) or not math.isfinite(value):
        raise ValueError(f"{name} musi być skończoną liczbą.")
    return value


def normalize_params(raw: dict | None = None) -> dict:
    """Merge partial parameters with defaults, then enforce the browser limits."""
    if raw is None:
        raw = {}
    if not isinstance(raw, dict):
        raise ValueError("Parametry muszą być obiektem JSON.")
    p = {**DEFAULTS, **raw}
    result = {}
    for key, (low,high) in BOUNDS.items():
        value = finite_number(p[key], key)
        if not low <= value <= high:
            raise ValueError(f"{key} musi należeć do {low}..{high}.")
        result[key] = value
    for key in ("phaseXDeg", "phaseYDeg"):
        result[key] = finite_number(p[key], key) % 360
    color = p["color"]
    if not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?", color):
        raise ValueError("Kolor musi mieć postać #RGB lub #RRGGBB.")
    result["color"] = ("#"+"".join(ch*2 for ch in color[1:]) if len(color)==4 else color).lower()
    if point_count(result) > MAX_POINTS:
        raise ValueError("Krzywa przekracza 120000 punktów. Skróć cycles lub zmniejsz freqY/freqX.")
    return result


def point_count(p: dict) -> int:
    return max(1, math.ceil(p["cycles"] * max(1, p["freqY"]/p["freqX"]) * SAMPLES_PER_CYCLE)) + 1


def _point(p: dict, u: float) -> tuple[float,float]:
    return (p["amplitudeX"] * math.exp(-p["decayX"]*u) * math.sin(2*math.pi*((u%1)+p["phaseXDeg"]/360)),
            p["amplitudeY"] * math.exp(-p["decayY"]*u) * math.sin(2*math.pi*(((u*(p["freqY"]/p["freqX"]))%1)+p["phaseYDeg"]/360)))


def point_at(raw: dict, u: float) -> tuple[float,float]:
    p = normalize_params(raw)
    u = finite_number(u, "u")
    if not 0 <= u <= 1000000:
        raise ValueError("u musi należeć do 0..1000000 okresów X.")
    return _point(p, u)


def generate_curve(raw: dict) -> list[tuple[float,float,float]]:
    p = normalize_params(raw)
    segments = point_count(p)-1
    result = []
    for i in range(segments+1):
        u = p["cycles"] if i == segments else p["cycles"]*i/segments
        x,y = _point(p,u)
        result.append((u,x,y))
    return result


def validate_catalogue(raw: dict) -> dict:
    if not isinstance(raw, dict) or raw.get("schemaVersion") != 1 or isinstance(raw.get("schemaVersion"), bool) or raw.get("kind") != "lissajous-catalogue" or raw.get("model") != MODEL or raw.get("timeUnit") != "X-periods":
        raise ValueError("To nie jest katalog harmonografu w wersji 1.")
    result = copy.deepcopy(raw)
    def complete(raw_params):
        if not isinstance(raw_params, dict) or set(raw_params) != set(DEFAULTS):
            raise ValueError("Katalog musi zawierać komplet parametrów w defaults oraz params.")
        return normalize_params(raw_params)
    result["defaults"] = complete(result.get("defaults"))
    if not isinstance(result.get("separateDecay"), bool) or (not result["separateDecay"] and result["defaults"]["decayX"] != result["defaults"]["decayY"]):
        raise ValueError("Przy wspólnym tłumieniu decayX musi być równe decayY.")
    presets = result.get("presets")
    if not isinstance(presets, list) or not 1 <= len(presets) <= 50:
        raise ValueError("Katalog musi mieć od 1 do 50 przykładów.")
    ids = set()
    for preset in presets:
        if not isinstance(preset, dict) or not isinstance(preset.get("id"), str) or not re.fullmatch(r"[a-z][a-z0-9-]{0,47}", preset["id"]) or preset["id"] in ids:
            raise ValueError("Niepoprawne lub powtórzone id przykładu.")
        ids.add(preset["id"])
        name = preset.get("name")
        if not isinstance(name, dict) or not all(isinstance(name.get(lang), str) and name[lang].strip() and len(name[lang]) <= 120 for lang in ("pl","en")):
            raise ValueError("Przykład potrzebuje nazw name.pl i name.en (maks. 120 znaków).")
        if "preservePen" in preset and not isinstance(preset["preservePen"], bool):
            raise ValueError("preservePen musi być wartością logiczną.")
        preset["params"] = complete(preset.get("params"))
        if not isinstance(preset.get("separateDecay"), bool) or (not preset["separateDecay"] and preset["params"]["decayX"] != preset["params"]["decayY"]):
            raise ValueError("Niepoprawny tryb tłumienia przykładu.")
    return result


def load_catalogue(path: str | Path) -> dict:
    path = Path(path)
    if path.stat().st_size > 1000000:
        raise ValueError("Katalog przekracza 1 MB.")
    return validate_catalogue(json.loads(path.read_text(encoding="utf-8")))


def write_json(path: str | Path, data: object) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False)+"\n", encoding="utf-8")
    return path


def save_catalogue(path: str | Path, raw: dict) -> Path:
    data = validate_catalogue(raw)
    if len((json.dumps(data, ensure_ascii=False, indent=2)+"\n").encode("utf-8")) > 1000000:
        raise ValueError("Katalog przekracza 1 MB.")
    return write_json(path,data)


def make_catalogue(ratios=((1,1),(1,2),(2,3),(3,4)), phase: float = 35, decay: float = .02, cycles: float = 24) -> dict:
    presets = []
    for i,pair in enumerate(ratios):
        if not isinstance(pair,(list,tuple)) or len(pair) != 2:
            raise ValueError("Każda proporcja musi mieć dwie częstotliwości.")
        fx,fy = pair
        params = normalize_params({"freqX":fx,"freqY":fy,"phaseYDeg":phase,"decayX":decay,"decayY":decay,"cycles":cycles})
        presets.append({"id":f"shape-{i+1}","name":{"pl":f"Proporcja {fx:g}:{fy:g}","en":f"Ratio {fx:g}:{fy:g}"},"params":params,"separateDecay":False})
    defaults = presets[0]["params"] if presets else normalize_params()
    return validate_catalogue({"schemaVersion":1,"kind":"lissajous-catalogue","model":MODEL,"timeUnit":"X-periods","defaults":defaults,"separateDecay":False,"presets":presets})


def export_settings(path: str | Path, params: dict, separate_decay: bool = False) -> Path:
    p = normalize_params(params)
    if not isinstance(separate_decay,bool) or (not separate_decay and p["decayX"] != p["decayY"]):
        raise ValueError("Niepoprawny tryb tłumienia.")
    return write_json(path,{"schemaVersion":1,"model":MODEL,"timeUnit":"X-periods","params":p,"separateDecay":separate_decay})


def export_svg(path: str | Path, params: dict, title: str = "Harmonograf · Lissajous") -> Path:
    p = normalize_params(params)
    points = generate_curve(p)
    commands = " ".join(("M" if i==0 else "L")+f"{500+420*x:.3f} {500-420*y:.3f}" for i,(_,x,y) in enumerate(points))
    metadata = html.escape(json.dumps({"model":MODEL,"timeUnit":"X-periods","params":p},ensure_ascii=False))
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000"><title>{html.escape(title)}</title><metadata>{metadata}</metadata><rect width="1000" height="1000" fill="white"/><path d="{commands}" fill="none" stroke="{p['color']}" stroke-width="{p['penWidth']}" stroke-linecap="round" stroke-linejoin="round"/></svg>\n'''
    path = Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(svg,encoding="utf-8")
    return path


def export_csv(path: str | Path, params: dict) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("w",encoding="utf-8",newline="") as handle:
        writer=csv.writer(handle)
        writer.writerow(["u_X_periods","x","y"])
        writer.writerows(generate_curve(params))
    return path


def self_check() -> None:
    circle = normalize_params({"freqX":1,"freqY":1,"phaseYDeg":90,"amplitudeY":1,"decayX":0,"decayY":0,"cycles":1})
    for _,x,y in generate_curve(circle):
        assert abs(x*x+y*y-1) < 1e-12
    assert point_count(circle)==129
    assert point_at(circle,0)==point_at(circle,1)
    validate_catalogue(make_catalogue())
    try:
        normalize_params({"freqX":.25,"freqY":12,"cycles":80})
    except ValueError:
        pass
    else:
        raise AssertionError("Missing point budget check")
    print("Lissajous: equation, circle, period, point budget and catalogue checks passed.")


def main() -> None:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--validate",type=Path)
    parser.add_argument("--self-check",action="store_true")
    parser.add_argument("--ratios",default="1:1,1:2,2:3,3:4")
    parser.add_argument("--phase",type=float,default=35)
    parser.add_argument("--decay",type=float,default=.02)
    parser.add_argument("--cycles",type=float,default=24)
    parser.add_argument("--output",type=Path,default=Path("generated"))
    args=parser.parse_args()
    if args.self_check:
        self_check();return
    if args.validate:
        catalogue=load_catalogue(args.validate)
        print(f"Poprawny katalog: {len(catalogue['presets'])} przykładów.");return
    try:
        ratios=[tuple(map(float,pair.split(":"))) for pair in args.ratios.split(",")]
        catalogue=make_catalogue(ratios,args.phase,args.decay,args.cycles)
    except ValueError as exc:
        parser.error(str(exc))
    save_catalogue(args.output/"Lissajous.config.json",catalogue)
    for preset in catalogue["presets"]:
        export_settings(args.output/(preset["id"]+".settings.json"),preset["params"],preset["separateDecay"])
        export_svg(args.output/(preset["id"]+".svg"),preset["params"],preset["name"]["pl"])
        export_csv(args.output/(preset["id"]+".csv"),preset["params"])
    print(f"Zapisano katalog, ustawienia i rysunki w {args.output.resolve()}")


if __name__ == "__main__":
    main()
