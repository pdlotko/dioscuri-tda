#!/usr/bin/env python3
"""Build the downloadable standalone MST toolkit from the website sources.

Run from any directory: python outreach/mst/build_package.py
The package keeps the public HTML entry points and all MST content in outreach/.
The shared packager includes entry.js and outreach/tools. It never writes
index.html, outreach.html or a README in the repository root.
"""

import argparse
import json
from pathlib import Path
import re
import sys
import zipfile

from mst_generator import load_catalogue


ASSETS = Path(__file__).resolve().parent
ROOT = ASSETS.parents[1]
REQUIRED = (
    "mst.css", "mst-core.js", "mst-app.js", "mst-library.css", "mst-library.js",
    "mst-generator.css", "mst-generator-core.js", "mst-generator-ui.js",
    "mst_generator.py", "MST_generatory.ipynb", "catalogues.json", "MST.schema.json",
    "Instrukcja_PL.txt", "README_PL.md", "README_generator_PL.md", "ROZBUDOWA_PL.md", "start_local.py",
)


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

    # One packaging implementation is shared by every outreach activity.
    # omit_download_links removes the redundant self-download link from the
    # bundled page template; the ZIP never embeds a copy of itself.
    tools_dir = ROOT / "outreach" / "tools"
    if not (tools_dir / "build_packages.py").is_file():
        raise ValueError("Brakuje outreach/tools/build_packages.py. Rozpakuj cały pakiet z katalogami shared/ i tools/.")
    sys.path.insert(0, str(tools_dir))
    from build_packages import build_package
    build_package(ROOT, "mst", output, omit_download_links=True)
    with zipfile.ZipFile(output) as archive:
        count = len(archive.infolist())
    print(f"Zapisano {output}: {count} plików, {output.stat().st_size} bajtów.")
    return output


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
