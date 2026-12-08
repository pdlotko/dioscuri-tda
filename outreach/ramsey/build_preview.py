#!/usr/bin/env python3
"""Build a self-contained, offline review copy from the deployable module."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent


def script_safe(text: str) -> str:
    # Protect the HTML parser even when a challenge description contains markup.
    return re.sub(r'</script', r'<\\/script', text, flags=re.IGNORECASE)


def build(output: Path) -> None:
    page = (ROOT / 'page.html').read_text(encoding='utf-8')
    for name in ('ramsey.css', 'updates.css', 'proof-map.css'):
        css = (ROOT / name).read_text(encoding='utf-8')
        page = re.sub(r'<link rel="stylesheet" href="' + re.escape(name) + r'(?:\?[^"]*)?">', lambda _: f'<style>\n{css}\n</style>', page)

    config_text = (ROOT / 'ramsey-configurations.json').read_text(encoding='utf-8')
    json.loads(config_text)  # Fail before creating output if the source is invalid.
    core = (ROOT / 'core.js').read_text(encoding='utf-8')
    worker = (ROOT / 'ramsey-worker.js').read_text(encoding='utf-8')
    worker = re.sub(r"importScripts\(['\"]core\.js(?:\?[^'\"]*)?['\"]\);?", '', worker)
    worker_source = core + '\n' + worker

    for name in ('core.js', 'config.js', 'graph-editor.js', 'proof-map.js', 'ramsey-app.js'):
        source = (ROOT / name).read_text(encoding='utf-8')
        if name == 'ramsey-app.js':
            source = source.replace("new URL('.', document.currentScript.src)",
                                    "new URL('.', document.currentScript.src || document.baseURI)")
            first = source.index("    const response = await fetch(")
            last = source.index("    if (notice) notice.hidden", first)
            source = (source[:first] + '    const BUILTIN_CONFIG = RamseyConfig.parse(' +
                      json.dumps(config_text, ensure_ascii=False) + ');\n' + source[last:])
            source = source.replace("new Worker(new URL('ramsey-worker.js?v=20261207', ASSET_BASE))",
                                    "new Worker(aiUrl=URL.createObjectURL(new Blob([" +
                                    json.dumps(worker_source, ensure_ascii=False) +
                                    "],{type:'text/javascript'})))")
        page = re.sub(r'<script src="' + re.escape(name) + r'(?:\?[^"]*)?"></script>',
                      lambda _: '<script>\n' + script_safe(source) + '\n</script>', page)

    if re.search(r'<script[^>]+src=|<link[^>]+rel=[\"\']stylesheet', page):
        raise RuntimeError('Preview still has external script or stylesheet dependencies.')
    page = page.replace('<title>Laboratorium Ramseya · Dioscuri TDA</title>',
                        '<title>Laboratorium Ramseya — podgląd aktualizacji</title>')
    page = re.sub(r'<section class="page"><details><summary>Notebook, dane.*?</section>', '', page, flags=re.DOTALL)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding='utf-8')
    print(f'{output} ({output.stat().st_size} bytes)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='Destination HTML file')
    args = parser.parse_args()
    build(args.output)
