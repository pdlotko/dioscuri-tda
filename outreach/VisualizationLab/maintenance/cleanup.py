"""Verify the modular installation and optionally remove unchanged legacy files.

Run from the repository root after copying the entire release.
No deletions take place without --apply. Requires Python 3.9 or later.
"""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).absolute().parent
LAB = HERE.parent
ROOT = LAB.parent.parent
PREFIX = Path('outreach/VisualizationLab')
TEXT = {'.js', '.py', '.ipynb', '.md', '.css', '.html', '.cpp', '.cjs', '.csv', '.json'}


def digest(path):
    data = path.read_bytes()
    if path.suffix in TEXT:
        data = data.replace(b'\r\n', b'\n')
    return hashlib.sha256(data).hexdigest()


def checked(base, name):
    """Reject absolute paths, path traversal and symbolic links in any component."""
    rel = Path(name)
    if rel.is_absolute() or '..' in rel.parts or rel.drive or not rel.parts:
        raise ValueError(f'Unsafe path {name}')
    path = base
    for part in rel.parts:
        path = path / part
        if path.is_symlink():
            raise ValueError(f'Symbolic link {path}')
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='remove verified old copies')
    args = parser.parse_args()
    if LAB != ROOT / PREFIX or LAB.resolve() != LAB or HERE.is_symlink():
        raise SystemExit('Run the supplied script in outreach/VisualizationLab/maintenance/.')
    with checked(HERE, 'inventory.json').open(encoding='utf-8') as stream:
        index = json.load(stream)
    installed = index['installed']
    if not {'VisualizationLab.html', 'outreach/VisualizationLab/index.html',
            'outreach/VisualizationLab/games/cars/plansze/manifest.json'} <= set(installed):
        raise SystemExit('Incomplete installation inventory.')
    errors = 0
    for name, expected in installed.items():
        path = checked(ROOT, name)
        if not path.is_file() or digest(path) != expected:
            print('Missing or changed release file', name)
            errors += 1
    if errors:
        raise SystemExit(f'{errors} installation issues. No files removed.')
    print('Release files verified', len(installed))
    candidates = []
    skipped = 0
    for name, expected in index['legacy'].items():
        rel = Path(name)
        if ((PREFIX / rel).as_posix() in installed or
                not (len(rel.parts) == 1 or
                     (len(rel.parts) == 2 and rel.parts[0] in ('plansze', 'distances')))):
            raise SystemExit(f'Unexpected legacy path {name}. No files removed.')
        try:
            path = checked(LAB, name)
        except ValueError as exc:
            print('Kept', exc)
            skipped += 1
            continue
        if not path.exists():
            continue
        if not path.is_file() or digest(path) != expected:
            print('Kept modified file or directory', name)
            skipped += 1
            continue
        candidates.append((name, expected))
        print('Eligible', name)
    removed = 0
    if args.apply:
        for name, expected in candidates:
            path = checked(LAB, name)
            if path.is_file() and digest(path) == expected:
                path.unlink()
                removed += 1
            else:
                print('Kept after change', name)
                skipped += 1
        print('Removed', removed)
    else:
        print('Preview only. Run again with --apply to remove eligible copies.')
    print('Eligible', len(candidates), 'Kept for review', skipped)
    if skipped:
        print('Review local changes manually before committing.')


if __name__ == '__main__':
    main()
