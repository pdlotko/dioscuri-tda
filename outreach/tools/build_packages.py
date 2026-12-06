#!/usr/bin/env python3
"""Build independent outreach ZIPs without index.html or outreach.html.

Each module owns package.json, complete page templates and all its resources.
Only tiny generated HTML entry points live in the repository root.
"""
import argparse
import html
import io
import json
from pathlib import Path
import re
import tempfile
import zipfile

EXCLUDE_PARTS = {'__pycache__', '.ipynb_checkpoints', '.git', 'generated'}
FORBIDDEN_ROOT = {'index.html', 'outreach.html'}


def manifest(root, slug):
    root = Path(root).resolve()
    if not re.fullmatch(r'[a-z][a-z0-9_-]*', slug):
        raise ValueError('Invalid module id: ' + slug)
    folder = root / 'outreach' / slug
    data = json.loads((folder / 'package.json').read_text(encoding='utf-8'))
    if data.get('id') != slug or data.get('version') != 1:
        raise ValueError('Invalid package.json: ' + slug)
    entries = data.get('entrypoints')
    if not isinstance(entries, dict) or not entries:
        raise ValueError('A module needs entrypoints: ' + slug)
    for name, spec in entries.items():
        if not re.fullmatch(r'[A-Za-z0-9_-]+\.html', name) or name in FORBIDDEN_ROOT:
            raise ValueError('Invalid public entry: ' + name)
        if not isinstance(spec, dict) or not isinstance(spec.get('title'), str):
            raise ValueError('Missing title: ' + name)
        template = (folder / spec['template']).resolve()
        if not template.is_relative_to(folder) or not template.is_file():
            raise ValueError('Missing or invalid template: ' + str(template))
    resources = [data['notebook'], *data['data']]
    if 'tabletop' in data:
        resources.append(data['tabletop'])
    for name in resources:
        resource = (folder / name).resolve()
        if not resource.is_relative_to(folder) or not resource.is_file():
            raise ValueError('Missing resource: ' + name)
    return data


def entry_html(slug, spec):
    title = html.escape(spec['title'])
    lang = html.escape(spec.get('lang', 'pl'), quote=True)
    page = html.escape('outreach/' + slug + '/' + spec['template'], quote=True)
    return (f'<!doctype html>\n<html lang="{lang}">\n<head>\n'
            '<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f'<title>{title}</title>\n'
            '<!-- Treść i kod strony są w outreach/. Ten plik zachowuje publiczny adres. -->\n'
            f'<script defer src="outreach/shared/entry.js" data-page="{page}"></script>\n'
            '</head>\n<body>\n'
            '<p role="status">Wczytywanie… / Loading…</p>\n'
            '<noscript>Ta strona wymaga JavaScript. / This page requires JavaScript.</noscript>\n'
            '</body>\n</html>\n').encode('utf-8')


def module_ids(root):
    return sorted(p.parent.name for p in (Path(root) / 'outreach').glob('*/package.json'))


def sync_entries(root, slugs):
    root = Path(root).resolve()
    seen = set()
    for slug in slugs:
        data = manifest(root, slug)
        for name, spec in data['entrypoints'].items():
            if name in seen:
                raise ValueError('Duplicate entry: ' + name)
            seen.add(name)
            (root / name).write_bytes(entry_html(slug, spec))
    return sorted(seen)


def content_for(root, slug, output=None, omit_download_links=True):
    root = Path(root).resolve()
    data = manifest(root, slug)
    result = {name: entry_html(slug, spec) for name, spec in data['entrypoints'].items()}
    for base in [root / 'outreach' / slug, root / 'outreach/shared', root / 'outreach/tools']:
        for path in sorted(base.rglob('*')):
            if not path.is_file() or path.is_symlink():
                continue
            rel = path.relative_to(root)
            if any(part in EXCLUDE_PARTS for part in rel.parts) or path.name.startswith('.'):
                continue
            if path.suffix in {'.pyc', '.tmp'} or (output and path.resolve() == Path(output).resolve()):
                continue
            if path.suffix.lower() == '.zip' and omit_download_links:
                continue
            blob = path.read_bytes()
            if omit_download_links and path.suffix == '.html':
                text = blob.decode('utf-8')
                text = re.sub(r'<a\b[^>]*data-library="completePackage"[^>]*>.*?</a>', '', text, flags=re.S)
                text = re.sub(r'<a\b[^>]*data-package-download[^>]*>.*?</a>', '', text, flags=re.S)
                blob = text.encode('utf-8')
            result[rel.as_posix()] = blob
    return result


def write_zip(contents, output):
    output = Path(output).resolve()
    if output.suffix.lower() != '.zip':
        raise ValueError('The output must have .zip extension.')
    if FORBIDDEN_ROOT.intersection(contents):
        raise ValueError('The package must not replace the site navigation.')
    for name in contents:
        path = Path(name)
        if path.is_absolute() or '..' in path.parts or (len(path.parts) > 1 and path.parts[0] != 'outreach'):
            raise ValueError('Invalid archive path: ' + name)
        if len(path.parts) == 1 and not name.endswith('.html'):
            raise ValueError('Only public HTML entries may be outside outreach/: ' + name)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, content in sorted(contents.items()):
            info = zipfile.ZipInfo(name, date_time=(2020,1,1,0,0,0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content, compresslevel=9)
    payload = buffer.getvalue()
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        if archive.testzip() is not None:
            raise ValueError('Archive CRC check failed.')
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, suffix='.tmp', delete=False) as handle:
        handle.write(payload)
        temporary = Path(handle.name)
    try:
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)
    return {'file': str(output), 'files': len(contents), 'bytes': len(payload)}


def build_package(root, slug, output, omit_download_links=True):
    return write_zip(content_for(root, slug, output, omit_download_links), output)


def build_combined(root, slugs, output, omit_download_links=False):
    contents = {}
    for slug in slugs:
        for name, blob in content_for(root, slug, output, omit_download_links).items():
            if name in contents and contents[name] != blob:
                raise ValueError('Conflicting files between packages: ' + name)
            contents[name] = blob
    return write_zip(contents, output)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--game', help='A module id, e.g. graphs. Omit for all installed modules.')
    parser.add_argument('--output', type=Path, help='Output ZIP (individual or combined).')
    parser.add_argument('--sync-entries', action='store_true', help='Regenerate tiny root entry files from package.json.')
    parser.add_argument('--include-downloads', action='store_true', help='Include existing nested ZIP downloads.')
    args = parser.parse_args(argv)
    root = Path(__file__).resolve().parents[2]
    slugs = [args.game] if args.game else module_ids(root)
    if not slugs:
        parser.error('No outreach modules found.')
    if args.sync_entries:
        print('Entries: ' + ', '.join(sync_entries(root, slugs)))
    if args.output:
        result = build_combined(root, slugs, args.output, omit_download_links=not args.include_downloads)
        print(json.dumps(result, ensure_ascii=False))
    elif not args.sync_entries:
        parser.error('Use --output or --sync-entries.')


if __name__ == '__main__':
    main()
