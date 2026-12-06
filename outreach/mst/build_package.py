#!/usr/bin/env python3
"""Build the downloadable standalone MST toolkit from the website sources.

Run from any directory: python outreach/mst/build_package.py
The package keeps the same root HTML entry points and outreach/mst asset paths.
Only the offline Home and Outreach landing pages are replaced with local links.
"""

import argparse
import io
import json
from pathlib import Path
import re
import tempfile
import zipfile

from mst_generator import load_catalogue


ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[1]
EXCLUDE_NAMES = {"MST_pakiet.zip", ".DS_Store"}
EXCLUDE_PARTS = {"__pycache__", ".ipynb_checkpoints", ".git"}
REQUIRED = (
    "mst.css", "mst-core.js", "mst-app.js", "mst-library.css", "mst-library.js",
    "mst-generator.css", "mst-generator-core.js", "mst-generator-ui.js",
    "mst_generator.py", "MST_generatory.ipynb", "catalogues.json", "MST.schema.json",
    "Instrukcja_PL.txt", "README_generator_PL.md", "ROZBUDOWA_PL.md", "start_local.py",
)


def entry(name, content):
    info = zipfile.ZipInfo(name, date_time=(2020, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o100644 << 16
    return info, content


def redirect(target, label):
    return (
        '<!doctype html><html lang="pl"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        f'<meta http-equiv="refresh" content="0;url={target}">'
        f'<title>MST</title><p><a href="{target}">{label}</a></p></html>\n'
    ).encode("utf-8")


def build(output):
    output = output.resolve()
    if output.suffix.lower() != '.zip':
        raise ValueError('Plik wynikowy musi mieć rozszerzenie .zip.')
    for name in REQUIRED:
        if not (ASSETS / name).is_file():
            raise ValueError(f"Brakuje pliku: {name}")
    registry = json.loads((ASSETS / "catalogues.json").read_text(encoding="utf-8"))
    if (type(registry.get("version")) is not int or registry["version"] != 1
            or not isinstance(registry.get("catalogues"), list) or not registry["catalogues"]):
        raise ValueError("Niepoprawny spis katalogów.")
    ids = set()
    for item in registry["catalogues"]:
        if (not isinstance(item, dict) or not isinstance(item.get("id"), str)
                or not re.fullmatch(r"[a-z0-9][a-z0-9_-]*", item["id"])
                or not isinstance(item.get("file"), str) or not item["file"].endswith('.json')
                or type(item.get("boards")) is not int or not 1 <= item["boards"] <= 500):
            raise ValueError("Niepoprawny wpis w spisie katalogów.")
        names = item.get("name")
        if (not isinstance(names, dict) or any(
                not isinstance(names.get(lang), str) or not names[lang].strip() for lang in ('pl', 'en'))):
            raise ValueError("Każdy katalog musi mieć nazwę pl/en.")
        if item["id"] in ids or item["id"] == "generated":
            raise ValueError("Powtórzony lub zarezerwowany identyfikator w spisie katalogów.")
        ids.add(item["id"])
        path = (ASSETS / item["file"]).resolve()
        if not path.is_relative_to(ASSETS):
            raise ValueError("Katalog JSON musi być wewnątrz outreach/mst/.")
        catalogue = load_catalogue(path)
        if len(catalogue["graphs"]) != item["boards"]:
            raise ValueError(f"Zaktualizuj boards w spisie dla {item['id']}.")
    if registry.get("default") not in ids:
        raise ValueError("Domyślny katalog nie występuje w spisie.")

    contents = {}
    for name in ["MST.html", "MST_generator.html"]:
        source = (ROOT / name).read_text(encoding="utf-8")
        if name == "MST.html":
            # A ZIP cannot contain a download of itself. The offline copy already
            # contains every resource, so omit only that redundant download link.
            source = re.sub(r'<a\b[^>]*data-library="completePackage"[^>]*>.*?</a>',
                            '', source, count=1, flags=re.DOTALL)
        contents[name] = source.encode("utf-8")
    for path in sorted(ASSETS.rglob("*")):
        if not path.is_file() or path.is_symlink() or path.resolve() == output:
            continue
        rel = path.relative_to(ASSETS)
        if any(part in EXCLUDE_PARTS for part in rel.parts) or path.name in EXCLUDE_NAMES:
            continue
        if path.suffix in {".pyc", ".tmp"}:
            continue
        contents["outreach/mst/" + rel.as_posix()] = path.read_bytes()
    contents["index.html"] = redirect("MST.html", "Otwórz grę MST / Open the MST game")
    contents["outreach.html"] = redirect("MST.html#materials", "Generator i materiały / Generator and materials")
    contents["README_PL.txt"] = (
        "MST — kompletny pakiet gry, generatorów i katalogów JSON\n\n"
        "Rozpakuj całość, zachowując folder outreach/mst/.\n"
        "Zalecane uruchomienie z katalogu paczki (Python 3.9 lub nowszy):\n"
        "    python outreach/mst/start_local.py\n"
        "Otworzy się gra MST.html; generator jest w MST_generator.html.\n"
        "Serwer działa tylko na Twoim komputerze. Zakończ go Ctrl+C.\n\n"
        "Można również otworzyć HTML bezpośrednio. Gdy przeglądarka blokuje\n"
        "wczytanie lokalnego JSON, wskaż plik ręcznie przyciskiem w grze.\n"
        "Do przekazywania plansz między generatorem a grą zalecany jest serwer.\n\n"
        "Generator Python i notebook znajdują się obok siebie w outreach/mst/.\n"
        "Instrukcje: Instrukcja_PL.txt, README_generator_PL.md, ROZBUDOWA_PL.md.\n"
        "Spis katalogów: outreach/mst/catalogues.json.\n"
        "PDF-y i SVG dotyczą 12 plansz podstawowych; nowe plansze eksportuje gra.\n\n"
        "Po zmianach odśwież archiwum: python outreach/mst/build_package.py\n"
        "Ta paczka do pracy lokalnej zawiera proste odnośniki Home/Outreach.\n"
        "Do aktualizacji całej strony Centrum użyj paczki wdrożeniowej,\n"
        "która zawiera właściwe index.html i outreach.html Centrum.\n"
    ).encode("utf-8")

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, content in sorted(contents.items()):
            info, content = entry(name, content)
            archive.writestr(info, content, compresslevel=9)
    payload = buffer.getvalue()
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        if archive.testzip() is not None:
            raise ValueError("Błąd kontroli archiwum.")
    output.parent.mkdir(parents=True, exist_ok=True)
    if output.exists() and output.read_bytes() == payload:
        print(f"Archiwum jest aktualne: {output} ({len(contents)} plików).")
        return
    with tempfile.NamedTemporaryFile(dir=output.parent, suffix=".tmp", delete=False) as handle:
        handle.write(payload)
        temporary = Path(handle.name)
    try:
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"Zapisano {output}: {len(contents)} plików, {len(payload)} bajtów.")


def main():
    parser = argparse.ArgumentParser(description="Zbuduj kompletny pakiet MST do pobrania.")
    parser.add_argument("--output", type=Path, default=ASSETS / "MST_pakiet.zip")
    args = parser.parse_args()
    try:
        build(args.output)
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f"Nie utworzono pakietu: {error}\n")


if __name__ == "__main__":
    main()
