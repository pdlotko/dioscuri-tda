#!/usr/bin/env python3
"""Ramsey: generator zadań 3–18 punktów; dokładna analiza 3–6 punktów, Python 3.10+."""

SEED = 20261129
GENERATED_TARGETS = ['triangle', 'cycle4', 'clique4', 'path3', 'path4', 'star3', 'cycle5']
COUNTS = {
    'completable_k4': 1, 'completable_k5': 2, 'blocked_k5': 1,
    'triangle_k5': 1, 'proof_k6': 2, 'sim_opening': 1,
    'cycle4-warmup': 1, 'cycle4-five': 1, 'cycle4-repair': 1,
    'cycle4-six': 1, 'sim-cycle4': 1,
    'clique4-warmup': 1, 'clique4-five': 1, 'clique4-repair': 1,
    'clique4-six': 1, 'sim-clique4': 1,
}
FIXED_EDGES = {
    'completable_k4': 3, 'completable_k5': 4, 'blocked_k5': 4,
    'triangle_k5': 5, 'proof_k6': 15, 'sim_opening': 6,
    'cycle4-warmup': 0, 'cycle4-five': 10, 'cycle4-repair': 5,
    'cycle4-six': 0, 'sim-cycle4': 0,
    'clique4-warmup': 0, 'clique4-five': 5, 'clique4-repair': 8,
    'clique4-six': 6, 'sim-clique4': 0,
}
DIFFICULTY = {
    'completable_k4': 1, 'completable_k5': 2, 'blocked_k5': 3,
    'triangle_k5': 2, 'proof_k6': 3, 'sim_opening': 4,
    'cycle4-warmup': 1, 'cycle4-five': 2, 'cycle4-repair': 3,
    'cycle4-six': 4, 'sim-cycle4': 2,
    'clique4-warmup': 1, 'clique4-five': 2, 'clique4-repair': 4,
    'clique4-six': 3, 'sim-clique4': 2,
}
AI_LEVEL = 2
EXPORT_FILENAME = 'ramsey-nowe.json'


from collections import Counter
from functools import lru_cache
from itertools import combinations, permutations, product
from pathlib import Path
import copy
import json
import math
import random
import re

COLOURS = ('red', 'blue')
TARGETS = ('triangle', 'cycle4', 'clique4', 'path3', 'path4', 'star3', 'cycle5')
VERTICES = 'ABCDEFGHIJKLMNOPQR'
BUILTIN_TARGETS = {
    'triangle': (3, ((0, 1), (0, 2), (1, 2))),
    'cycle4': (4, ((0, 1), (1, 2), (2, 3), (0, 3))),
    'clique4': (4, tuple(combinations(range(4), 2))),
    'path3': (3, ((0, 1), (1, 2))),
    'path4': (4, ((0, 1), (1, 2), (2, 3))),
    'star3': (4, ((0, 1), (0, 2), (0, 3))),
    'cycle5': (5, ((0, 1), (1, 2), (2, 3), (3, 4), (0, 4))),
}
MAX_BYTES = 1024 * 1024
ID_RE = re.compile(r'[a-z][a-z0-9_-]{0,63}')
POPCOUNT = int.bit_count if hasattr(int, 'bit_count') else lambda x: bin(x).count('1')


def integral(value):
    return (type(value) is int or
            (type(value) is float and math.isfinite(value) and value.is_integer()))


def target_definition(target='triangle'):
    """Return a validated simple connected target; copies are non-induced."""
    if isinstance(target, str):
        if target not in BUILTIN_TARGETS:
            raise ValueError('Unknown target: ' + target)
        n, edges = BUILTIN_TARGETS[target]
        return {'id': target, 'n': n, 'edges': [list(e) for e in edges]}
    if not isinstance(target, dict) or set(target) - {'id', 'n', 'edges', 'name'}:
        raise ValueError('Custom target must use id, n, edges and optional name.')
    if target.get('id') != 'custom' or not integral(target.get('n')) or not 2 <= target['n'] <= 6:
        raise ValueError('Custom target requires id=custom and 2..6 vertices.')
    n = int(target['n'])
    values = target.get('edges')
    if not isinstance(values, list) or not values:
        raise ValueError('Custom target requires a nonempty edge array.')
    edges, seen = [], set()
    for value in values:
        if (not isinstance(value, (list, tuple)) or len(value) != 2 or
                any(not integral(v) or not 0 <= v < n for v in value) or value[0] == value[1]):
            raise ValueError('Custom edges are pairs of distinct vertex indices in 0..n-1.')
        edge = tuple(sorted(map(int, value)))
        if edge in seen:
            raise ValueError('Duplicate custom target edge.')
        seen.add(edge)
        edges.append(edge)
    reached = {0}
    while True:
        expanded = reached | {v for a, b in edges for u, v in ((a, b), (b, a)) if u in reached}
        if expanded == reached:
            break
        reached = expanded
    if len(reached) != n:
        raise ValueError('Custom target must be connected and have no isolated vertices.')
    result = {'id': 'custom', 'n': n, 'edges': [list(e) for e in sorted(edges)]}
    if 'name' in target:
        validate_text(target['name'], 160, 'target.name')
        result['name'] = copy.deepcopy(target['name'])
    return result


def validate_target(target):
    return target_definition(target)


def target_key(target='triangle'):
    definition = target_definition(target)
    return json.dumps({'n': definition['n'], 'edges': sorted(definition['edges'])}, separators=(',', ':'))


@lru_cache(maxsize=None)
def edge_names(n):
    if not integral(n) or not 3 <= n <= 18:
        raise ValueError('Board size must be an integer from 3 to 18.')
    return tuple(a + b for a, b in combinations(VERTICES[:int(n)], 2))


def active_edge_names(n, board_edges=None):
    names = edge_names(n)
    if board_edges is None:
        return names
    if (not isinstance(board_edges, (list, tuple)) or
            any(not isinstance(e, str) or e not in names for e in board_edges) or
            len(set(board_edges)) != len(board_edges)):
        raise ValueError('boardEdges must be distinct canonical names of board edges.')
    wanted = set(board_edges)
    return tuple(e for e in names if e in wanted)


def pattern_edges(n, target='triangle'):
    """Enumerate all embeddings only for the small exact-analysis boards."""
    if n > 6:
        raise ValueError('pattern_edges enumerates only n=3..6; use monochromatic_patterns for larger boards.')
    return _pattern_edges(int(n), target_key(target))


@lru_cache(maxsize=256)
def _pattern_edges(n, key):
    definition = json.loads(key)
    edges = definition['edges']
    patterns = set()
    for image in permutations(VERTICES[:n], definition['n']):
        patterns.add(tuple(sorted(''.join(sorted((image[a], image[b]))) for a, b in edges)))
    return tuple(sorted(patterns))


def pattern_masks(n, target='triangle'):
    names = edge_names(n)
    return tuple(sum(1 << names.index(edge) for edge in edges)
                 for edges in pattern_edges(n, target))


def colour_masks(n, edges):
    names = edge_names(n)
    if not isinstance(edges, dict) or set(edges) - set(names) or any(c not in COLOURS for c in edges.values()):
        raise ValueError('Invalid edge or colour.')
    red = sum(1 << names.index(e) for e, c in edges.items() if c == 'red')
    blue = sum(1 << names.index(e) for e, c in edges.items() if c == 'blue')
    return red, blue


class PatternMatches(list):
    """Matches plus an explicit exhaustion flag; a capped list is not an exact count."""
    def __init__(self):
        super().__init__()
        self.complete = True
        self.nodes = 0


class SearchLimitError(ValueError):
    pass


def monochromatic_patterns(n, edges, target='triangle', *, limit=100, node_limit=250_000):
    """Find non-induced copies in the coloured graph (bounded on large boards).

    Check result.complete before claiming an exact count or absence. An empty
    incomplete result never proves that the target is absent.
    """
    colour_masks(n, edges)
    definition = target_definition(target)
    k, pattern = definition['n'], definition['edges']
    result = PatternMatches()
    if k > n:
        return result
    if n <= 6:
        for required in pattern_edges(n, target):
            colour = edges.get(required[0])
            if colour is not None and all(edges.get(e) == colour for e in required):
                result.append({'vertices': ''.join(sorted(set(''.join(required)))),
                               'edges': list(required), 'colour': colour})
        return result
    neighbours = [set() for _ in range(k)]
    for a, b in pattern:
        neighbours[a].add(b)
        neighbours[b].add(a)
    order = []
    while len(order) < k:
        rest = set(range(k)) - set(order)
        order.append(max(rest, key=lambda v: (len(neighbours[v] & set(order)), len(neighbours[v]), -v)))
    seen = set()
    for colour in COLOURS:
        adjacency = {v: set() for v in VERTICES[:n]}
        for edge, assigned in edges.items():
            if assigned == colour:
                a, b = edge
                adjacency[a].add(b)
                adjacency[b].add(a)
        image = {}
        def visit(depth, used):
            result.nodes += 1
            if result.nodes > node_limit:
                result.complete = False
                return False
            if depth == k:
                names = tuple(sorted(''.join(sorted((image[a], image[b]))) for a, b in pattern))
                signature = (colour, names)
                if signature not in seen:
                    if len(result) >= limit:
                        result.complete = False
                        return False
                    seen.add(signature)
                    result.append({'vertices': ''.join(sorted(used)), 'edges': list(names), 'colour': colour})
                return True
            vertex = order[depth]
            previous = neighbours[vertex] & set(image)
            if previous:
                candidates = set.intersection(*(adjacency[image[u]] for u in previous)) - used
            else:
                candidates = set(VERTICES[:n]) - used
            for value in sorted(candidates):
                if len(adjacency[value]) < len(neighbours[vertex]):
                    continue
                image[vertex] = value
                if not visit(depth + 1, used | {value}):
                    del image[vertex]
                    return False
                del image[vertex]
            return True
        if not visit(0, set()):
            break
    return result


def full_solution_masks(n, target='triangle', board_edges=None):
    if n not in (3, 4, 5, 6):
        raise ValueError('Exact completion enumeration is supported only for n=3..6.')
    active = active_edge_names(n, board_edges)
    return _full_solution_masks(int(n), target_key(target), active)


@lru_cache(maxsize=128)
def _full_solution_masks(n, key, active):
    names = edge_names(n)
    active_set = set(active)
    patterns = [sum(1 << names.index(e) for e in pattern)
                for pattern in _pattern_edges(n, key) if set(pattern) <= active_set]
    indices = [names.index(e) for e in active]
    full = sum(1 << i for i in indices)
    solutions = []
    for code in range(1 << len(active)):
        red = sum(1 << index for bit, index in enumerate(indices) if code & (1 << bit))
        blue = full ^ red
        if all(red & p != p and blue & p != p for p in patterns):
            solutions.append(red)
    return tuple(solutions)


def solution_map(n, red_mask, board_edges=None):
    active = set(active_edge_names(n, board_edges))
    return {edge: 'red' if red_mask & (1 << i) else 'blue'
            for i, edge in enumerate(edge_names(n)) if edge in active}


def completion_analysis(n, edges, target='triangle', board_edges=None):
    active = active_edge_names(n, board_edges)
    if set(edges) - set(active):
        raise ValueError('A coloured edge is absent from the host board.')
    red, blue = colour_masks(n, edges)
    valid = [mask for mask in full_solution_masks(n, target, active)
             if mask & red == red and mask & blue == 0]
    return {'count': len(valid), 'witness': solution_map(n, valid[0], active) if valid else None,
            'unrestricted_completions': 2 ** (len(active) - len(edges)),
            'reason': 'exact enumeration of all colourings of the present board edges'}


def minimum_repair(n, edges, target='triangle', board_edges=None):
    active = active_edge_names(n, board_edges)
    if set(edges) - set(active):
        raise ValueError('A coloured edge is absent from the host board.')
    red, blue = colour_masks(n, edges)
    solutions = full_solution_masks(n, target, active)
    if not solutions:
        return None
    best = None
    for mask in solutions:
        mismatches = (red & ~mask) | (blue & mask)
        distance = POPCOUNT(mismatches)
        if best is None or distance < best['distance']:
            best = {'distance': distance,
                    'erase': [e for i, e in enumerate(edge_names(n)) if mismatches & (1 << i)],
                    'witness': solution_map(n, mask, active)}
            if distance == 0:
                break
    return best


def proof_witness(edges, pivot='A'):
    if set(edges) != set(edge_names(6)) or any(c not in COLOURS for c in edges.values()):
        raise ValueError('Proof needs all 15 edges of K6 coloured.')
    if pivot not in 'ABCDEF':
        raise ValueError('Pivot must be A..F.')
    key = lambda a, b: ''.join(sorted((a, b)))
    neighbours = {c: [v for v in 'ABCDEF' if v != pivot and edges[key(v, pivot)] == c]
                  for c in COLOURS}
    colour = next(c for c in COLOURS if len(neighbours[c]) >= 3)
    chosen = neighbours[colour][:3]
    for a, b in combinations(chosen, 2):
        if edges[key(a, b)] == colour:
            return {'pivot': pivot, 'spoke_colour': colour, 'neighbours': chosen,
                    'branch': 'same', 'triangle': ''.join(sorted((pivot, a, b))),
                    'triangle_colour': colour}
    return {'pivot': pivot, 'spoke_colour': colour, 'neighbours': chosen,
            'branch': 'opposite', 'triangle': ''.join(sorted(chosen)),
            'triangle_colour': 'blue' if colour == 'red' else 'red'}


def replay_sim(moves, target='triangle', n=6, board_edges=None):
    active = active_edge_names(n, board_edges)
    edges = {}
    for turn, name in enumerate(moves):
        if name not in active or name in edges:
            raise ValueError('Unknown, absent, noncanonical or repeated Sim edge: ' + str(name))
        edges[name] = COLOURS[turn % 2]
        matches = monochromatic_patterns(n, edges, target)
        if matches:
            raise ValueError('The Sim opening ends in a loss at move %d.' % (turn + 1))
        if not matches.complete:
            raise SearchLimitError('Could not establish that the Sim opening is nonterminal within the search budget.')
        if len(edges) == len(active):
            raise ValueError('The Sim opening already ends in a full-board draw.')
    return edges


def analysis_metadata(n, edges, target='triangle', board_edges=None):
    active = active_edge_names(n, board_edges)
    matches = monochromatic_patterns(n, edges, target)
    metadata = {'target': copy.deepcopy(target), 'coloured_edges': len(edges),
                'board_edges': len(active), 'patternCount': len(matches),
                'pattern_count_exact': matches.complete}
    if n <= 6:
        analysis = completion_analysis(n, edges, target, active)
        repair = minimum_repair(n, edges, target, active)
        metadata.update({'completion_count': analysis['count'], 'count_method': analysis['reason'],
                         'minimum_erases': repair['distance'] if repair is not None else None})
    else:
        metadata.update({'completion_count': None, 'minimum_erases': None,
                         'count_method': 'not computed: exhaustive completion analysis is limited to 3..6 vertices'})
    return metadata


ROOT_KEYS = {'schema', 'id', 'title', 'description', 'tasks', 'metadata'}
TASK_KEYS = {'id', 'title', 'description', 'mode', 'difficulty', 'n', 'target',
             'edges', 'moves', 'settings', 'boardEdges', 'metadata'}
SETTINGS_KEYS = {'opponent', 'humanColor', 'aiLevel'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate_text(value, limit, path):
    if isinstance(value, str):
        values = [value]
    else:
        require(isinstance(value, dict) and bool(value) and set(value) <= {'pl', 'en'},
                path + ': use a string or an object with pl and/or en strings.')
        values = list(value.values())
    for text in values:
        require(isinstance(text, str), path + ': language values must be strings.')
        require(len(text) <= limit, path + ': text exceeds %d Unicode characters.' % limit)


def validate_id(value, path):
    require(isinstance(value, str) and ID_RE.fullmatch(value) is not None,
            path + ': expected [a-z][a-z0-9_-]{0,63}.')


def validate_task(task, path='task'):
    require(isinstance(task, dict), path + ': expected an object.')
    require(not (set(task) - TASK_KEYS), path + ': unknown task keys.')
    require({'id', 'title', 'mode', 'difficulty', 'n'} <= set(task), path + ': missing required fields.')
    validate_id(task['id'], path + '.id')
    validate_text(task['title'], 160, path + '.title')
    if 'description' in task:
        validate_text(task['description'], 4000, path + '.description')
    if 'metadata' in task:
        require(isinstance(task['metadata'], dict), path + '.metadata: expected an object.')
    mode = task['mode']
    target = task.get('target', 'triangle')
    require(mode in ('experiment', 'proof', 'sim'), path + ': unsupported mode.')
    target_definition(target)
    require(integral(task['difficulty']) and 1 <= task['difficulty'] <= 4, path + ': difficulty must be an integer 1..4.')
    require(integral(task['n']), path + ': n must be an integer.')
    n = int(task['n'])
    require((n == 6 if mode == 'proof' else 3 <= n <= 18), path + ': invalid n for this mode.')
    board = active_edge_names(n, task.get('boardEdges'))
    require(mode != 'proof' or set(board) == set(edge_names(6)), path + ': Proof requires a complete K6 board.')
    require(mode != 'proof' or target == 'triangle', path + ': Proof supports only triangle.')
    if mode in ('experiment', 'proof'):
        require('moves' not in task and 'settings' not in task, path + ': only Sim accepts moves/settings.')
        edges = task.get('edges', {})
        require(isinstance(edges, dict), path + '.edges: expected an object.')
        require(not (set(edges) - set(board)), path + ': invalid or noncanonical edge.')
        require(all(c in COLOURS for c in edges.values()), path + ': colours must be red or blue.')
        if mode == 'proof':
            require(set(edges) == set(edge_names(6)), path + ': Proof requires all 15 edges.')
    else:
        require('edges' not in task, path + ': Sim uses moves, never edges.')
        moves = task.get('moves', [])
        require(isinstance(moves, list) and all(isinstance(e, str) for e in moves), path + ': moves must be an array of edge names.')
        replay_sim(moves, target, n, board)
        settings = task.get('settings', {})
        require(isinstance(settings, dict) and not (set(settings) - SETTINGS_KEYS), path + ': invalid Sim settings.')
        require(settings.get('opponent', 'local') in ('local', 'ai'), path + ': invalid opponent.')
        require(settings.get('opponent', 'local') != 'ai' or (n == 6 and len(board) == 15), path + ': AI requires the complete K6 board.')
        require(settings.get('opponent', 'local') != 'ai' or task.get('metadata', {}).get('playRule') != 'make', path + ': Build-the-pattern games support local players only.')
        require(settings.get('humanColor', 'red') in COLOURS, path + ': invalid humanColor.')
        level = settings.get('aiLevel', 2)
        require(integral(level) and 1 <= level <= 4, path + ': aiLevel must be an integer 1..4.')


def pack_bytes(pack):
    pretty = (json.dumps(pack, ensure_ascii=False, indent=2, allow_nan=False) + '\n').encode('utf-8')
    if len(pretty) <= MAX_BYTES:
        return pretty
    return json.dumps(pack, ensure_ascii=False, separators=(',', ':'), allow_nan=False).encode('utf-8')


def validate_pack(pack):
    require(isinstance(pack, dict), 'Root must be an object.')
    require(not (set(pack) - ROOT_KEYS), 'Unknown root keys.')
    require({'schema', 'id', 'title', 'tasks'} <= set(pack), 'Missing required root fields.')
    require(pack['schema'] == 'ramsey-lab/v1', 'Unsupported schema.')
    validate_id(pack['id'], 'id')
    validate_text(pack['title'], 160, 'title')
    if 'description' in pack:
        validate_text(pack['description'], 4000, 'description')
    if 'metadata' in pack:
        require(isinstance(pack['metadata'], dict), 'metadata must be an object.')
    require(isinstance(pack['tasks'], list) and 1 <= len(pack['tasks']) <= 200, 'tasks must contain 1..200 items.')
    seen = set()
    for index, task in enumerate(pack['tasks']):
        validate_task(task, 'tasks[%d]' % index)
        require(task['id'] not in seen, 'Duplicate task id: ' + task['id'])
        seen.add(task['id'])
    try:
        size = len(pack_bytes(pack))
    except (TypeError, ValueError) as error:
        raise ValueError('Only finite valid JSON data can be exported: ' + str(error)) from error
    require(size <= MAX_BYTES, 'UTF-8 JSON exceeds 1 MiB.')
    return {'tasks': len(pack['tasks']), 'bytes': size,
            'modes': dict(Counter(t['mode'] for t in pack['tasks'])),
            'targets': dict(Counter(t.get('target', 'triangle') if isinstance(t.get('target', 'triangle'), str) else 'custom' for t in pack['tasks']))}


def load_pack(path):
    raw = Path(path).read_bytes()
    require(len(raw) <= MAX_BYTES, 'The file exceeds 1 MiB.')
    def unique_object(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, 'Duplicate JSON property: ' + key)
            result[key] = value
        return result
    def reject_nonfinite(value):
        raise ValueError('JSON does not allow ' + value)
    result = json.loads(raw.decode('utf-8-sig'), object_pairs_hook=unique_object, parse_constant=reject_nonfinite)
    validate_pack(result)
    return result


# category -> (target, vertex count, construction kind, stable first ID or None)
RECIPES = {
    'completable_k4': ('triangle', 4, 'partial', None),
    'completable_k5': ('triangle', 5, 'partial', None),
    'blocked_k5': ('triangle', 5, 'blocked', None),
    'triangle_k5': ('triangle', 5, 'repair', None),
    'proof_k6': ('triangle', 6, 'proof', None),
    'sim_opening': ('triangle', 6, 'sim', None),
    'cycle4-warmup': ('cycle4', 4, 'empty', 'cycle4-warmup'),
    'cycle4-five': ('cycle4', 5, 'complete', 'cycle4-five'),
    'cycle4-repair': ('cycle4', 5, 'repair', 'cycle4-repair'),
    'cycle4-six': ('cycle4', 6, 'empty', 'cycle4-six'),
    'sim-cycle4': ('cycle4', 6, 'sim', 'sim-cycle4'),
    'clique4-warmup': ('clique4', 4, 'empty', 'clique4-warmup'),
    'clique4-five': ('clique4', 5, 'partial', 'clique4-five'),
    'clique4-repair': ('clique4', 6, 'repair', 'clique4-repair'),
    'clique4-six': ('clique4', 6, 'partial', 'clique4-six'),
    'sim-clique4': ('clique4', 6, 'sim', 'sim-clique4'),
}
TARGET_TEXT = {'triangle': ('Trójkąty', 'Triangles'), 'cycle4': ('Cykle C4', 'Four-cycles'),
               'clique4': ('Kliki K4 / 3-sympleksy', 'K4 cliques / 3-simplices'),
               'path3': ('Ścieżki P3', 'P3 paths'), 'path4': ('Ścieżki P4', 'P4 paths'),
               'star3': ('Gwiazdy K1,3', 'K1,3 stars'), 'cycle5': ('Cykle C5', 'Five-cycles')}
TARGET_GOALS = {
    'triangle': ('nie powstał jednokolorowy trójkąt C₃', 'a monochromatic triangle C₃'),
    'cycle4': ('nie powstał jednokolorowy cykl C₄', 'a monochromatic cycle C₄'),
    'clique4': ('nie powstała jednokolorowa klika K₄', 'a monochromatic clique K₄'),
    'path3': ('nie powstała jednokolorowa ścieżka P₃', 'a monochromatic path P₃'),
    'path4': ('nie powstała jednokolorowa ścieżka P₄', 'a monochromatic path P₄'),
    'star3': ('nie powstała jednokolorowa gwiazda K₁,₃', 'a monochromatic star K₁,₃'),
    'cycle5': ('nie powstał jednokolorowy cykl C₅', 'a monochromatic cycle C₅'),
}


def bi(pl, en):
    return {'pl': pl, 'en': en}


def experiment_task(identifier, title, description, n, edges, difficulty, target='triangle', seed=None, category='baseline', board_edges=None):
    task = {'id': identifier, 'title': title, 'description': description, 'mode': 'experiment',
            'target': copy.deepcopy(target), 'difficulty': difficulty, 'n': n,
            'edges': {k: edges[k] for k in edge_names(n) if k in edges},
            'metadata': {'category': category, 'seed': seed,
                         'analysis': analysis_metadata(n, edges, target, board_edges)}}
    if board_edges is not None:
        task['boardEdges'] = list(active_edge_names(n, board_edges))
    validate_task(task)
    return task


def proof_task(identifier, title, description, edges, difficulty, seed=None):
    return {'id': identifier, 'title': title, 'description': description, 'mode': 'proof',
            'target': 'triangle', 'difficulty': difficulty, 'n': 6,
            'edges': {k: edges[k] for k in edge_names(6)},
            'metadata': {'seed': seed, 'proof_from_A': proof_witness(edges)}}


def sim_task(identifier, title, description, moves, difficulty, opponent, ai_level, target='triangle', seed=None, n=6, board_edges=None):
    replay_sim(moves, target, n, board_edges)
    task = {'id': identifier, 'title': title, 'description': description, 'mode': 'sim',
            'target': copy.deepcopy(target), 'difficulty': difficulty, 'n': n, 'moves': list(moves),
            'settings': {'opponent': opponent, 'humanColor': 'red', 'aiLevel': ai_level},
            'metadata': {'seed': seed, 'next_player': COLOURS[len(moves) % 2]}}
    if board_edges is not None:
        task['boardEdges'] = list(active_edge_names(n, board_edges))
    validate_task(task)
    return task


def baseline_tasks(ai_level):
    all_red = {k: 'red' for k in edge_names(6)}
    opposite = dict(all_red)
    opposite.update({k: 'blue' for k in ('AE', 'AF', 'BC', 'BD', 'CD')})
    return [
        experiment_task('warmup', bi('Rozgrzewka: cztery punkty', 'Warm-up: four points'),
                        bi('Pokoloruj wszystkie krawędzie bez jednobarwnego trójkąta.', 'Colour every edge without a single-colour triangle.'), 4, {}, 1),
        experiment_task('five', bi('Pięć punktów', 'Five points'),
                        bi('Przewidź, czy da się dokończyć planszę bez jednobarwnego trójkąta.', 'Predict whether this board can be completed without a single-colour triangle.'), 5, {}, 2),
        experiment_task('repair', bi('Wróć do wcześniejszej decyzji', 'Revisit an earlier choice'),
                        bi('Czy możesz zachować trzy czerwone krawędzie i poprawnie dokończyć kolorowanie?', 'Can you keep the three red edges and complete the colouring?'),
                        5, {'AB': 'red', 'AC': 'red', 'AD': 'red'}, 3),
        experiment_task('six', bi('Co zmienia szósty punkt?', 'What changes with a sixth point?'),
                        bi('Porównaj z pięcioma punktami, a potem przejdź do dowodu.', 'Compare with five points, then explore the proof.'), 6, {}, 4),
        sim_task('sim-local', bi('Sim: dwie osoby', 'Sim: two players'),
                 bi('Czerwony zaczyna. Własny jednobarwny trójkąt oznacza przegraną.', 'Red starts. A triangle in your own colour means you lose.'), [], 2, 'local', ai_level),
        sim_task('sim-computer', bi('Sim: z komputerem', 'Sim: against the computer'),
                 bi('Grasz czerwonym i zaczynasz. Unikaj własnego trójkąta.', 'You play red and move first. Avoid a triangle in your colour.'), [], 2, 'ai', ai_level),
        proof_task('proof-same', bi('Dowód: pierwszy przypadek', 'Proof: the first case'),
                   bi('Wybierz A i znajdź trójkąt zawierający ten punkt.', 'Choose A and find a triangle containing it.'), all_red, 1),
        proof_task('proof-opposite', bi('Dowód: drugi przypadek', 'Proof: the second case'),
                   bi('Wybierz A. Zbadaj połączenia między trzema czerwonymi sąsiadami.', 'Choose A. Inspect the connections between its three red neighbours.'), opposite, 2),
    ]


@lru_cache(maxsize=11)
def blocked_triangle_candidates(fixed_count):
    result = []
    for selected in combinations(edge_names(5), fixed_count):
        for colours in product(COLOURS, repeat=fixed_count):
            edges = dict(zip(selected, colours))
            if not monochromatic_patterns(5, edges) and completion_analysis(5, edges)['count'] == 0:
                result.append(tuple(edges.items()))
    return tuple(result)


def safe_sim_opening(rng, length, target='triangle'):
    nodes, failed = 0, set()
    def visit(moves, edges):
        nonlocal nodes
        nodes += 1
        if nodes > 250_000:
            raise ValueError('Sim generation budget reached. Reduce opening length or change SEED.')
        if len(moves) == length:
            return list(moves)
        state = tuple(edges.get(k, '') for k in edge_names(6))
        if state in failed:
            return None
        free = [k for k in edge_names(6) if k not in edges]
        rng.shuffle(free)
        for edge in free:
            edges[edge] = COLOURS[len(moves) % 2]
            if not monochromatic_patterns(6, edges, target):
                answer = visit(moves + [edge], edges)
                if answer is not None:
                    del edges[edge]
                    return answer
            del edges[edge]
        failed.add(state)
        return None
    answer = visit([], {})
    if answer is None:
        raise ValueError('No nonterminal opening found at this length.')
    replay_sim(answer, target)
    return answer


def improve_instructions(tasks):
    """Use task-specific goals and lock only tasks that ask to retain their seed."""
    for task in tasks:
        target = task.get('target', 'triangle')
        if not isinstance(target, str) or target not in TARGET_GOALS:
            continue
        metadata = task.setdefault('metadata', {})
        if metadata.get('activity') == 'hunt' or metadata.get('playRule') == 'make' or metadata.get('extension'):
            continue
        goal_pl, goal_en = TARGET_GOALS[target]
        if task['mode'] == 'experiment':
            category = metadata.get('category', '')
            repair = task['id'] == 'repair' or 'repair' in category or task['id'] == 'generated-triangle-k5-01'
            if repair:
                task['description'] = bi(
                    'Napraw początek: usuń możliwie mało kolorów, a potem pokoloruj wszystkie krawędzie tak, aby ' + goal_pl + '.',
                    'Repair the starting position: erase as few colours as possible, then colour every edge while avoiding ' + goal_en + '.')
                metadata['lockInitial'] = False
            else:
                task['description'] = bi('Pokoloruj krawędzie na czerwono lub niebiesko tak, aby ' + goal_pl + '.',
                                         'Colour the edges red or blue to avoid ' + goal_en + '.')
                if task.get('edges'):
                    task['description']['pl'] += ' Zachowaj kolory początkowych krawędzi.'
                    task['description']['en'] += ' Keep the initially assigned colours.'
                    metadata['lockInitial'] = True
            if target == 'cycle4':
                metadata['teaching'] = bi('Cykl C₄ tworzą cztery różne wierzchołki i cztery krawędzie zamykające pętlę. Przekątne mogą mieć dowolny kolor. Przecięcie narysowanych krawędzi nie jest nowym wierzchołkiem.',
                                          'A C₄ uses four distinct vertices and four edges closing a loop. Diagonals may have any colour. A crossing of drawn edges is not a new vertex.')
            elif target == 'clique4':
                metadata['teaching'] = bi('Klika K₄ wymaga wszystkich sześciu krawędzi między czterema wierzchołkami. Cztery krawędzie cyklu nie wystarczą.',
                                          'A K₄ clique requires all six edges between four vertices. The four edges of a cycle are not enough.')
            else:
                metadata['teaching'] = bi('Jednokolorowy trójkąt wymaga trzech różnych wierzchołków i trzech krawędzi tego samego koloru. Na K₅ można go uniknąć: czerwony pięciokąt i niebieskie przekątne są dwoma cyklami C₅.',
                                          'A monochromatic triangle requires three distinct vertices and three edges in one colour. K₅ can avoid it: a red pentagon and blue diagonals form two C₅ cycles.')
            if task['id'] in ('six', 'cycle4-six'):
                task['description']['pl'] += ' Sprawdź swoją próbę i wyjaśnij, dlaczego na sześciu punktach nie da się osiągnąć celu.'
                task['description']['en'] += ' Check your attempt and explain why six vertices make the goal impossible.'
            metadata['nextStep'] = bi('Zmień jedno połączenie. Co zmieniło się w wykrytych wzorach?', 'Change one connection. What changed in the detected patterns?')
        elif task['mode'] == 'sim':
            task['description'] = bi('Kolorujcie po jednej wolnej krawędzi na zmianę. Czerwony zaczyna. Graj tak, aby ' + goal_pl + ' w twoim kolorze: jego utworzenie oznacza przegraną.',
                                      'Take turns colouring one unused edge. Red starts. You lose if you create ' + goal_en + ' in your own colour.')


def extension_tasks(ai_level=2):
    """Deterministic activities: new targets, hosts, searches and both win rules."""
    tasks = []
    def exp(identifier, pl_title, en_title, pl, en, n, target, edges=None, board=None, level=2, teaching=None, **meta):
        item = experiment_task(identifier, bi(pl_title, en_title), bi(pl, en), n, edges or {}, level,
                               target, category='extension', board_edges=board)
        item['metadata'].update({'extension': True, **meta})
        if teaching:
            item['metadata']['teaching'] = bi(*teaching)
        tasks.append(item)
        return item
    exp('path3-warmup', 'Dwie krawędzie, dwa kolory', 'Two edges, two colours',
        'Pokoloruj dwie krawędzie tak, aby nie powstała jednokolorowa ścieżka P₃. Wybierz kolor, a potem krawędź.',
        'Colour the two edges to avoid a monochromatic P₃ path. Choose a colour, then an edge.',
        3, 'path3', board=['AB', 'BC'], level=1,
        teaching=('P₃ ma trzy wierzchołki i dwie krawędzie. Tutaj wystarczy nadać krawędziom różne kolory. Dodaj trzecią krawędź AC: czy cel nadal jest osiągalny?',
                  'P₃ has three vertices and two edges. Different colours solve this board. Add the third edge AC: is the goal still possible?'))
    exp('path4-warmup', 'Ścieżka o trzech krokach', 'A three-edge path',
        'Pokoloruj wszystkie krawędzie tak, aby nie powstała jednokolorowa ścieżka P₄: trzy kolejne krawędzie na czterech różnych wierzchołkach.',
        'Colour every edge to avoid a monochromatic P₄: three consecutive edges on four distinct vertices.',
        4, 'path4', level=1,
        teaching=('Ścieżka P₄ nie musi być prosta na rysunku. Na K₄ czerwony trójkąt i niebieska gwiazda nie zawierają P₄. Dodatkowe krawędzie między wybranymi wierzchołkami nie usuwają znalezionej ścieżki.',
                  'A P₄ need not look straight in the drawing. A red triangle and blue star on K₄ avoid P₄. Additional edges between the selected vertices do not invalidate a path.'))
    exp('star3-warmup', 'Trzy ramiona gwiazdy', 'A three-arm star',
        'Pokoloruj wszystkie krawędzie tak, aby z żadnego wierzchołka nie wychodziły trzy krawędzie jednego koloru.',
        'Colour every edge so that no vertex has three incident edges in the same colour.',
        4, 'star3', level=1,
        teaching=('Gwiazda K₁,₃ ma jeden środek, trzy liście i trzy wymagane krawędzie. Połączenia między liśćmi są dozwolone.',
                  'K₁,₃ has one centre, three leaves and three required edges. Connections between leaves are allowed.'))
    exp('cycle5-warmup', 'Pętla z pięciu krawędzi', 'A five-edge loop',
        'Pokoloruj wszystkie krawędzie tak, aby nie powstał jednokolorowy cykl C₅. Cykl musi odwiedzić pięć różnych wierzchołków i wrócić do początku.',
        'Colour every edge to avoid a monochromatic C₅. The cycle must visit five distinct vertices and return to the start.',
        5, 'cycle5',
        teaching=('Skrzyżowania na rysunku nie są wierzchołkami cyklu. Liczą się kolejne połączenia i ich kolory, a nie kształt pięciokąta.',
                  'Crossings in the drawing are not cycle vertices. Consecutive connections and colours matter, not the shape of the pentagon.'))
    exp('cycle5-eight', 'Osiem punktów bez C₅', 'Eight vertices without C₅',
        'Pokoloruj wszystkie 28 krawędzi tak, aby nie powstał jednokolorowy cykl C₅. Spróbuj podzielić osiem punktów na dwie grupy po cztery.',
        'Colour all 28 edges to avoid a monochromatic C₅. Try splitting the eight vertices into two groups of four.',
        8, 'cycle5', level=3,
        teaching=('Pokoloruj połączenia wewnątrz obu grup na czerwono, a między grupami na niebiesko. Czerwone składowe mają tylko cztery wierzchołki. Niebieski graf jest dwudzielny, więc każdy jego cykl ma parzystą długość.',
                  'Colour edges within each group red and between groups blue. Red components have only four vertices. The blue graph is bipartite, so every blue cycle has even length.'))
    eight = {a+b: ('red' if (a in 'ABCD') == (b in 'ABCD') else 'blue')
             for a, b in combinations(VERTICES[:8], 2)}
    exp('cycle5-eight-witness', 'Sprawdź podział 4 + 4', 'Check the 4 + 4 partition',
        'Sprawdź, że to pełne kolorowanie nie zawiera jednokolorowego cyklu C₅. Wskaż dwie czerwone grupy i wyjaśnij, dlaczego niebieski cykl musi mieć parzystą długość.',
        'Check that this complete colouring contains no monochromatic C₅. Identify the two red groups and explain why every blue cycle has even length.',
        8, 'cycle5', edges=eight, level=3,
        teaching=('To konkretny przykład unikający C₅ na ośmiu wierzchołkach. Sam przykład nie dowodzi, co dzieje się na większych planszach.',
                  'This is a concrete C₅-free colouring on eight vertices. This example alone does not establish what happens on larger boards.'))
    paw = {'id': 'custom', 'n': 4, 'edges': [[0, 1], [1, 2], [0, 2], [2, 3]],
           'name': bi('trójkąt z ogonkiem', 'triangle with a tail')}
    exp('custom-paw', 'Własny wzór: trójkąt z ogonkiem', 'Custom target: triangle with a tail',
        'Pokoloruj krawędzie tak, aby nie powstał jednokolorowy trójkąt z dołączoną czwartą krawędzią prowadzącą do nowego wierzchołka.',
        'Colour the edges to avoid a monochromatic triangle with a fourth edge leading from the triangle to a new vertex.',
        5, paw, level=2,
        teaching=('Ten własny wzór ma cztery wierzchołki i cztery wymagane krawędzie. Szukamy kopii nieindukowanej: dodatkowe połączenia między jego wierzchołkami są dozwolone.',
                  'This custom target has four vertices and four required edges. Copies are non-induced: extra edges between its vertices are allowed.'))
    exp('host-house', 'Własna plansza: domek', 'Custom board: a house',
        'Pokoloruj sześć widocznych krawędzi domku tak, aby nie powstał jednokolorowy trójkąt. Nie dodawaj brakujących połączeń.',
        'Colour the six visible edges of the house to avoid a monochromatic triangle. Do not add the missing connections.',
        5, 'triangle', board=['AB', 'BC', 'CD', 'AD', 'BE', 'CE'], level=1,
        teaching=('Graf planszy i zakazany wzór to dwa różne obiekty. Na tej planszy kolorujemy tylko sześć obecnych krawędzi; nieobecne połączenia nie są krawędziami czekającymi na kolor.',
                  'The board graph and the forbidden target are different objects. Only the six present edges are coloured; absent connections are not uncoloured edges waiting for a colour.'))
    residues = {j*j % 17 for j in range(1, 17)}
    paley = {VERTICES[a] + VERTICES[b]: ('red' if (b-a) % 17 in residues else 'blue')
             for a, b in combinations(range(17), 2)}
    check = monochromatic_patterns(17, paley, 'clique4')
    if check or not check.complete:
        raise AssertionError('The Paley K17 witness was not verified.')
    exp('clique4-seventeen', '17 punktów: przykład bez K₄', '17 vertices: a K₄-free example',
        'Sprawdź to pełne kolorowanie 17 punktów: nie ma w nim jednokolorowej kliki K₄. Wybierz dowolne cztery punkty i porównaj sześć łączących je krawędzi.',
        'Inspect this complete colouring of 17 vertices: it has no monochromatic K₄. Choose any four vertices and compare the six connecting edges.',
        17, 'clique4', edges=paley, level=4,
        teaching=('Wierzchołkom A–Q przypisano liczby 0–16. Różnice modulo 17 należące do {1,2,4,8,9,13,15,16} dają czerwone krawędzie, pozostałe niebieskie. Sprawdzenie wszystkich 2380 czwórek potwierdza brak jednokolorowego K₄. Jest to dolne ograniczenie dla liczby Ramseya, a nie dowód ograniczenia górnego.',
                  'Assign 0–16 to A–Q. Differences modulo 17 in {1,2,4,8,9,13,15,16} give red edges; the others give blue edges. Checking all 2380 four-vertex subsets confirms there is no monochromatic K₄. This is a lower-bound example, not a proof of an upper bound.'))
    exp('clique4-eighteen', 'Dodaj osiemnasty punkt', 'Add an eighteenth vertex',
        'Zachowaj kolory krawędzi między A–Q. Pokoloruj 17 nowych połączeń z punktem R i obserwuj pojawiające się jednokolorowe kliki K₄.',
        'Keep the colours between A–Q. Colour the 17 new edges incident to R and inspect any monochromatic K₄ cliques that appear.',
        18, 'clique4', edges=paley, level=4, lockInitial=True,
        teaching=('Znaleziony K₄ jest świadkiem dla danego kolorowania. Przejrzenie kilku prób nie jest dowodem dotyczącym wszystkich kolorowań.',
                  'A detected K₄ is a witness for that colouring. Trying several colourings is not a proof about all colourings.'))
    for identifier, target, n, title_pl, title_en in [
        ('sim-path4', 'path4', 6, 'Pojedynek: unikaj ścieżki P₄', 'Duel: avoid a P₄ path'),
        ('sim-star3', 'star3', 6, 'Pojedynek: unikaj gwiazdy', 'Duel: avoid a star'),
        ('sim-cycle5-large', 'cycle5', 8, 'Pojedynek na ośmiu punktach', 'Duel on eight vertices')]:
        gpl, gen = TARGET_GOALS[target]
        item = sim_task(identifier, bi(title_pl, title_en),
                        bi('Kolorujcie po jednej wolnej krawędzi na zmianę. Czerwony zaczyna. Graj tak, aby ' + gpl + ' w twoim kolorze: jego utworzenie oznacza przegraną.',
                           'Take turns colouring one unused edge. Red starts. You lose if you create ' + gen + ' in your own colour.'),
                        [], 2, 'local', ai_level, target, n=n)
        item['metadata']['extension'] = True
        tasks.append(item)
    for identifier, target, pl, en in [('make-path4', 'path4', 'Zbuduj ścieżkę przed przeciwnikiem', 'Be first to build a P₄'),
                                        ('make-cycle4', 'cycle4', 'Zbuduj cykl przed przeciwnikiem', 'Be first to build a C₄')]:
        shape_pl = 'ścieżkę P₄ (trzy krawędzie, cztery różne punkty)' if target == 'path4' else 'cykl C₄ (cztery krawędzie zamykające pętlę)'
        shape_en = 'a P₄ path (three edges, four distinct vertices)' if target == 'path4' else 'a C₄ cycle (four edges closing a loop)'
        item = sim_task(identifier, bi(pl, en),
                        bi('Kolorujcie po jednej wolnej krawędzi na zmianę. Wygrywa osoba, która jako pierwsza utworzy we własnym kolorze ' + shape_pl + '. Czerwony zaczyna.',
                           'Take turns colouring one unused edge. The first player to create ' + shape_en + ' in their own colour wins. Red starts.'),
                        [], 2, 'local', ai_level, target)
        item['metadata'].update({'extension': True, 'playRule': 'make',
            'teaching': bi('Tutaj utworzenie wzoru daje zwycięstwo. Porównaj swoje decyzje z wariantem, w którym ten sam wzór oznacza przegraną.',
                           'Here, creating the target wins. Compare your choices with the variant where the same target loses.')})
        tasks.append(item)
    crossed = {'AB': 'blue', 'AC': 'red', 'AD': 'red', 'BC': 'red', 'BD': 'red', 'CD': 'red'}
    exp('hunt-cycle4-crossed', 'Znajdź cykl, który się przecina', 'Find a crossing cycle',
        'Zaznacz dokładnie cztery czerwone krawędzie tworzące jeden cykl C₄, a następnie sprawdź wybór. Przecięcie na rysunku nie jest dodatkowym wierzchołkiem.',
        'Select exactly four red edges forming one C₄, then check your choice. A crossing in the drawing is not an extra vertex.',
        4, 'cycle4', edges=crossed, level=2, activity='hunt',
        teaching=('A–C–B–D–A jest czerwonym cyklem C₄. Jego przekątne AB i CD mają różne kolory; to nie usuwa cyklu.',
                  'A–C–B–D–A is a red C₄. Its diagonals AB and CD have different colours; this does not invalidate the cycle.'))
    paw_colours = {edge: ('red' if edge in {'AB', 'AC', 'BC', 'CD'} else 'blue') for edge in edge_names(5)}
    exp('hunt-paw', 'Znajdź trójkąt z ogonkiem', 'Find a triangle with a tail',
        'Zaznacz dokładnie cztery krawędzie jednego koloru: trzy tworzące trójkąt oraz czwartą prowadzącą z niego do nowego wierzchołka. Sprawdź wybór.',
        'Select exactly four edges in one colour: three forming a triangle and one leading from the triangle to a new vertex. Check your choice.',
        5, paw, edges=paw_colours, level=2, activity='hunt',
        teaching=('Czerwone krawędzie AB, AC, BC tworzą trójkąt, a CD jest ogonkiem. Położenie wierzchołków i dodatkowe krawędzie nie zmieniają tego dopasowania.',
                  'Red edges AB, AC and BC form a triangle; CD is the tail. Vertex positions and extra edges do not change this match.'))
    return tasks


def build_pack(seed, enabled, counts, fixed, difficulty, ai_level, include_extensions=True):
    require(type(seed) is int and 0 <= seed <= 2 ** 31 - 1, 'SEED must be an integer in 0..2^31-1.')
    require(isinstance(enabled, (list, tuple)) and len(enabled) == len(set(enabled)) and set(enabled) <= set(TARGETS),
            'GENERATED_TARGETS must list distinct supported target names.')
    require(set(counts) == set(fixed) == set(difficulty) == set(RECIPES), 'Parameter dictionaries must contain all documented categories.')
    require(type(ai_level) is int and 1 <= ai_level <= 4, 'AI_LEVEL must be an integer 1..4.')
    for category, (target, n, kind, stable) in RECIPES.items():
        require(type(counts[category]) is int and 0 <= counts[category] <= 192, 'Counts must be nonnegative integers.')
        require(type(difficulty[category]) is int and 1 <= difficulty[category] <= 4, 'Pedagogical difficulty must be an integer 1..4.')
        k = fixed[category]
        maximum = 14 if kind == 'sim' else len(edge_names(n))
        require(type(k) is int and 0 <= k <= maximum, 'Invalid fixed-edge count: ' + category)
        if kind == 'empty':
            require(k == 0, category + ' starts empty; use fixed_edges=0.')
        if kind in ('complete', 'proof'):
            require(k == len(edge_names(n)), category + ' requires a full colouring.')
        if kind == 'repair':
            require(k >= len(pattern_edges(n, target)[0]), category + ' needs enough edges for the selected target.')
    extensions = extension_tasks(ai_level) if include_extensions else []
    extensions = [t for t in extensions if not isinstance(t['target'], str) or t['target'] in enabled]
    total = 8 + sum(counts[c] for c, recipe in RECIPES.items() if recipe[0] in enabled) + len(extensions)
    require(total <= 200, 'Baseline plus generated tasks exceeds 200.')
    rng = random.Random(seed)
    tasks = baseline_tasks(ai_level)
    for category, (target, n, kind, stable) in RECIPES.items():
        if target not in enabled:
            continue
        for index in range(1, counts[category] + 1):
            identifier = (stable if index == 1 else stable + '-%d' % index) if stable else 'generated-' + category.replace('_', '-') + '-%02d' % index
            label_pl, label_en = TARGET_TEXT[target]
            title = bi('%s: %d punkty · %d' % (label_pl, n, index) if n == 4 else '%s: %d punktów · %d' % (label_pl, n, index),
                       '%s: %d points · %d' % (label_en, n, index))
            goal_pl, goal_en = TARGET_GOALS[target]
            desc = bi('Pokoloruj krawędzie na czerwono lub niebiesko tak, aby ' + goal_pl + '. Zachowaj kolory początkowych krawędzi.',
                      'Colour the edges red or blue to avoid ' + goal_en + '. Keep the initially assigned colours.')
            level, k = difficulty[category], fixed[category]
            edges = {}
            if kind in ('partial', 'complete'):
                solutions = full_solution_masks(n, target)
                require(bool(solutions), 'This target and board have no valid full colouring.')
                witness = solution_map(n, rng.choice(solutions))
                selected = list(edge_names(n)) if kind == 'complete' else rng.sample(list(edge_names(n)), k)
                edges = {e: witness[e] for e in selected}
            elif kind == 'blocked':
                candidates = blocked_triangle_candidates(k)
                require(bool(candidates), 'No blocked triangle-free K5 position has that fixed-edge count. Try 3 or 4.')
                edges = dict(rng.choice(candidates))
            elif kind == 'repair':
                require(bool(full_solution_masks(n, target)), 'Erasing colours cannot fix an unavoidable target at this board size.')
                chosen = rng.choice(pattern_edges(n, target))
                colour = rng.choice(COLOURS)
                edges = {e: colour for e in chosen}
                rest = [e for e in edge_names(n) if e not in edges]
                edges.update({e: rng.choice(COLOURS) for e in rng.sample(rest, k - len(chosen))})
                desc = bi('Napraw kolorowanie: usuń możliwie mało kolorów, a potem dokończ planszę tak, aby ' + TARGET_GOALS[target][0] + '.',
                          'Repair the colouring: erase as few colours as possible, then complete the board while avoiding ' + TARGET_GOALS[target][1] + '.')
            elif kind == 'proof':
                edges = {e: rng.choice(COLOURS) for e in edge_names(6)}
            elif kind == 'sim':
                moves = safe_sim_opening(rng, k, target)
                title = bi('Sim · ' + label_pl, 'Sim · ' + label_en)
                desc = bi('Kolorujcie po jednej wolnej krawędzi na zmianę. Czerwony zaczyna. Graj tak, aby ' + TARGET_GOALS[target][0] + ' w twoim kolorze: jego utworzenie oznacza przegraną.',
                          'Take turns colouring one unused edge. Red starts. You lose if you create ' + TARGET_GOALS[target][1] + ' in your colour.')
                tasks.append(sim_task(identifier, title, desc, moves, level, 'ai' if not stable else 'local', ai_level, target, seed))
                continue
            if kind == 'proof':
                tasks.append(proof_task(identifier, title,
                    bi('Wybierz punkt i przejdź oba przypadki dowodu istnienia trójkąta.', 'Choose a point and work through both cases of the triangle proof.'), edges, level, seed))
            else:
                tasks.append(experiment_task(identifier, title, desc, n, edges, level, target, seed, category))
    pack = {'schema': 'ramsey-lab/v1', 'id': 'ramsey-starter-%d' % seed,
            'title': bi('Ramsey: trójkąty, cykle i sympleksy', 'Ramsey: triangles, cycles and simplices'),
            'description': bi('Zadania do eksperymentów, analizy własnych decyzji i gry Sim. Każde zadanie określa wzór, którego unikamy.',
                              'Tasks for experiments, analysing your own choices and playing Sim. Each task specifies the pattern to avoid.'),
            'tasks': tasks + extensions, 'metadata': {'generator': 'Ramsey_generator.ipynb', 'generator_version': '2.0',
                'seed': seed, 'generated_targets': list(enabled), 'counts': dict(counts), 'fixed_edges': dict(fixed),
                'pedagogical_difficulty': dict(difficulty), 'ai_level': ai_level,
                'scope': '3–18 labelled vertices; red/blue edges; connected non-induced targets; exact completion only for n<=6'}}
    improve_instructions(pack['tasks'])
    validate_pack(pack)
    return pack



def save_pack(pack, path, *, overwrite=False):
    """Validate then atomically save a pack; existing files require explicit opt-in."""
    import os
    import tempfile
    validate_pack(pack)
    target = Path(path)
    if target.exists() and not overwrite:
        raise FileExistsError(f"Plik już istnieje: {target}. Wybierz inną nazwę lub overwrite=True.")
    target.parent.mkdir(parents=True, exist_ok=True)
    name = None
    try:
        with tempfile.NamedTemporaryFile('wb', dir=target.parent, prefix='.'+target.name+'.', delete=False) as handle:
            name = handle.name
            handle.write(pack_bytes(pack))
        os.replace(name, target)
    finally:
        if name and Path(name).exists():
            Path(name).unlink()
    return target


def main(argv=None):
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest='command', required=True)
    gen = actions.add_parser('generate', help='Wygeneruj zestaw zadań.')
    gen.add_argument('--seed', type=int, default=SEED)
    gen.add_argument('--output', type=Path, default=Path('ramsey-nowe.json'))
    gen.add_argument('--targets', nargs='+', choices=list(TARGETS), default=GENERATED_TARGETS)
    gen.add_argument('--force', action='store_true', help='Pozwól zastąpić istniejący plik wyjściowy.')
    check = actions.add_parser('validate', help='Sprawdź zestaw JSON.')
    check.add_argument('file', type=Path)
    args = parser.parse_args(argv)
    if args.command == 'validate':
        print(json.dumps(validate_pack(load_pack(args.file)), ensure_ascii=False, indent=2))
    else:
        pack = build_pack(args.seed, args.targets, COUNTS, FIXED_EDGES, DIFFICULTY, AI_LEVEL)
        output = save_pack(pack, args.output, overwrite=args.force)
        print(output.resolve())
        print(json.dumps(validate_pack(pack), ensure_ascii=False))


# Keep editable notebook parameters in the notebook's own namespace.
__all__ = [name for name in globals() if not name.startswith('_') and name not in
           {'SEED','GENERATED_TARGETS','COUNTS','FIXED_EDGES','DIFFICULTY','AI_LEVEL','EXPORT_FILENAME'}]

if __name__ == '__main__':
    main()
