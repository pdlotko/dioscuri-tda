#!/usr/bin/env python3
"""Build readable PL/EN tabletop guides from each module's tabletop.json."""
from pathlib import Path
import json


def build_guides(root):
    outputs = []
    for path in sorted((Path(root) / 'outreach').glob('*/tabletop.json')):
        data = json.loads(path.read_text(encoding='utf-8'))
        sections = []
        for language in ('pl', 'en'):
            heading = data['title'][language]
            sections += [f'# {heading}', '', data['intro'][language], '']
            sections += ['## Pliki do pobrania' if language == 'pl' else '## Downloads', '']
            for item in data['downloads']:
                sections.append(f"- [{item['label'][language]}]({item['file']}) — {item['format']}, {item['language'].upper()}. {item['description'][language]}")
            sections += ['', '## Druk i przygotowanie' if language == 'pl' else '## Printing and preparation', '']
            sections += [f'{i}. {text}' for i, text in enumerate(data['print'][language], 1)]
            sections += ['', '## Potrzebne materiały' if language == 'pl' else '## Equipment', '', data['equipment'][language], '']
            sections += ['## Gra przy stole' if language == 'pl' else '## Playing at a table', '']
            sections += [f'{i}. {text}' for i, text in enumerate(data['play'][language], 1)]
            sections += ['', '## Wersje i uwagi' if language == 'pl' else '## Editions and notes', '']
            sections += ['- ' + text for text in data.get('notes', {}).get(language, [])]
            sections += ['', '---', '']
        output = path.parent / 'STACJONARNIE_PL_EN.md'
        output.write_text('\n'.join(sections), encoding='utf-8')
        outputs.append(str(output.relative_to(root)))
    return outputs


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    print('\n'.join(build_guides(root)))
