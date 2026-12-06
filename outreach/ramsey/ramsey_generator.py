#!/usr/bin/env python3
"""Ramsey: dokładny generator i walidator zadań, Python 3.10+, biblioteka standardowa."""

SEED = 20261129
GENERATED_TARGETS = ['triangle', 'cycle4', 'clique4']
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
TARGETS = ('triangle', 'cycle4', 'clique4')
MAX_BYTES = 1024 * 1024
ID_RE = re.compile(r'[a-z][a-z0-9_-]{0,63}')
POPCOUNT = int.bit_count if hasattr(int, 'bit_count') else lambda x: bin(x).count('1')


def integral(value):
    return (type(value) is int or
            (type(value) is float and math.isfinite(value) and value.is_integer()))


@lru_cache(maxsize=None)
def edge_names(n):
    return tuple(a + b for a, b in combinations('ABCDEF'[:int(n)], 2))


@lru_cache(maxsize=None)
def pattern_edges(n, target='triangle'):
    vertices = 'ABCDEF'[:int(n)]
    if target == 'triangle':
        return tuple((a + b, a + c, b + c) for a, b, c in combinations(vertices, 3))
    if target == 'clique4':
        return tuple(tuple(a + b for a, b in combinations(group, 2))
                     for group in combinations(vertices, 4))
    if target != 'cycle4':
        raise ValueError('Unknown target.')
    result = []
    for group in combinations(vertices, 4):
        a = group[0]
        for b, c, d in permutations(group[1:]):
            if b < d:  # same cycle reversed is counted only once
                result.append(tuple(sorted(''.join(sorted(pair)) for pair in
                                           ((a, b), (b, c), (c, d), (d, a)))))
    return tuple(result)


@lru_cache(maxsize=None)
def pattern_masks(n, target='triangle'):
    names = edge_names(n)
    return tuple(sum(1 << names.index(edge) for edge in edges)
                 for edges in pattern_edges(n, target))


def colour_masks(n, edges):
    names = edge_names(n)
    if set(edges) - set(names) or any(c not in COLOURS for c in edges.values()):
        raise ValueError('Invalid edge or colour.')
    red = sum(1 << names.index(e) for e, c in edges.items() if c == 'red')
    blue = sum(1 << names.index(e) for e, c in edges.items() if c == 'blue')
    return red, blue


def monochromatic_patterns(n, edges, target='triangle'):
    red, blue = colour_masks(n, edges)
    result = []
    for keys, mask in zip(pattern_edges(n, target), pattern_masks(n, target)):
        for colour, coloured in (('red', red), ('blue', blue)):
            if coloured & mask == mask:
                result.append({'vertices': ''.join(sorted(set(''.join(keys)))),
                               'edges': list(keys), 'colour': colour})
    return result


@lru_cache(maxsize=9)
def full_solution_masks(n, target='triangle'):
    if n not in (4, 5, 6) or target not in TARGETS:
        raise ValueError('Only n=4..6 and the three documented targets are supported.')
    patterns = pattern_masks(n, target)
    # Set bit = red; unset bit = blue. All edges are coloured in a full solution.
    return tuple(mask for mask in range(1 << len(edge_names(n)))
                 if all((mask & pattern) != 0 and (mask & pattern) != pattern
                        for pattern in patterns))


def solution_map(n, red_mask):
    return {edge: 'red' if red_mask & (1 << i) else 'blue'
            for i, edge in enumerate(edge_names(n))}


def completion_analysis(n, edges, target='triangle'):
    red, blue = colour_masks(n, edges)
    valid = [mask for mask in full_solution_masks(n, target)
             if mask & red == red and mask & blue == 0]
    return {'count': len(valid), 'witness': solution_map(n, valid[0]) if valid else None,
            'unrestricted_completions': 2 ** (len(edge_names(n)) - len(edges)),
            'reason': 'exact enumeration of all full colourings'}


def minimum_repair(n, edges, target='triangle'):
    red, blue = colour_masks(n, edges)
    solutions = full_solution_masks(n, target)
    if not solutions:
        return None
    best = None
    for mask in solutions:
        mismatches = (red & ~mask) | (blue & mask)
        distance = POPCOUNT(mismatches)
        if best is None or distance < best['distance']:
            best = {'distance': distance,
                    'erase': [e for i, e in enumerate(edge_names(n)) if mismatches & (1 << i)],
                    'witness': solution_map(n, mask)}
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


def replay_sim(moves, target='triangle'):
    edges = {}
    for turn, name in enumerate(moves):
        if name not in edge_names(6) or name in edges:
            raise ValueError('Unknown, noncanonical or repeated Sim edge: ' + str(name))
        edges[name] = COLOURS[turn % 2]
        if monochromatic_patterns(6, edges, target):
            raise ValueError('The Sim opening ends in a loss at move %d.' % (turn + 1))
        if len(edges) == 15:
            raise ValueError('The Sim opening already ends in a full-board draw.')
    return edges


def analysis_metadata(n, edges, target='triangle'):
    analysis = completion_analysis(n, edges, target)
    repair = minimum_repair(n, edges, target)
    return {'target': target, 'coloured_edges': len(edges),
            'patternCount': len(monochromatic_patterns(n, edges, target)),
            'completion_count': analysis['count'], 'count_method': analysis['reason'],
            'minimum_erases': repair['distance'] if repair is not None else None}


ROOT_KEYS = {'schema', 'id', 'title', 'description', 'tasks', 'metadata'}
TASK_KEYS = {'id', 'title', 'description', 'mode', 'difficulty', 'n', 'target',
             'edges', 'moves', 'settings', 'metadata'}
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
    require(target in TARGETS, path + ': unsupported target.')
    require(integral(task['difficulty']) and 1 <= task['difficulty'] <= 4, path + ': difficulty must be an integer 1..4.')
    require(integral(task['n']), path + ': n must be an integer.')
    n = int(task['n'])
    require(n in ((4, 5, 6) if mode == 'experiment' else (6,)), path + ': invalid n for this mode.')
    require(mode != 'proof' or target == 'triangle', path + ': Proof supports only triangle.')
    if mode in ('experiment', 'proof'):
        require('moves' not in task and 'settings' not in task, path + ': only Sim accepts moves/settings.')
        edges = task.get('edges', {})
        require(isinstance(edges, dict), path + '.edges: expected an object.')
        require(not (set(edges) - set(edge_names(n))), path + ': invalid or noncanonical edge.')
        require(all(c in COLOURS for c in edges.values()), path + ': colours must be red or blue.')
        if mode == 'proof':
            require(set(edges) == set(edge_names(6)), path + ': Proof requires all 15 edges.')
    else:
        require('edges' not in task, path + ': Sim uses moves, never edges.')
        moves = task.get('moves', [])
        require(isinstance(moves, list) and all(isinstance(e, str) for e in moves), path + ': moves must be an array of edge names.')
        replay_sim(moves, target)
        settings = task.get('settings', {})
        require(isinstance(settings, dict) and not (set(settings) - SETTINGS_KEYS), path + ': invalid Sim settings.')
        require(settings.get('opponent', 'local') in ('local', 'ai'), path + ': invalid opponent.')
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
            'targets': dict(Counter(t.get('target', 'triangle') for t in pack['tasks']))}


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
               'clique4': ('Kliki K4 / 3-sympleksy', 'K4 cliques / 3-simplices')}


def bi(pl, en):
    return {'pl': pl, 'en': en}


def experiment_task(identifier, title, description, n, edges, difficulty, target='triangle', seed=None, category='baseline'):
    return {'id': identifier, 'title': title, 'description': description, 'mode': 'experiment',
            'target': target, 'difficulty': difficulty, 'n': n,
            'edges': {k: edges[k] for k in edge_names(n) if k in edges},
            'metadata': {'category': category, 'seed': seed, 'analysis': analysis_metadata(n, edges, target)}}


def proof_task(identifier, title, description, edges, difficulty, seed=None):
    return {'id': identifier, 'title': title, 'description': description, 'mode': 'proof',
            'target': 'triangle', 'difficulty': difficulty, 'n': 6,
            'edges': {k: edges[k] for k in edge_names(6)},
            'metadata': {'seed': seed, 'proof_from_A': proof_witness(edges)}}


def sim_task(identifier, title, description, moves, difficulty, opponent, ai_level, target='triangle', seed=None):
    replay_sim(moves, target)
    return {'id': identifier, 'title': title, 'description': description, 'mode': 'sim',
            'target': target, 'difficulty': difficulty, 'n': 6, 'moves': list(moves),
            'settings': {'opponent': opponent, 'humanColor': 'red', 'aiLevel': ai_level},
            'metadata': {'seed': seed, 'next_player': COLOURS[len(moves) % 2]}}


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


def build_pack(seed, enabled, counts, fixed, difficulty, ai_level):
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
    total = 8 + sum(counts[c] for c, recipe in RECIPES.items() if recipe[0] in enabled)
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
            desc = bi('Zachowaj nadane kolory. Przewidź, czy można dokończyć planszę bez wybranego jednobarwnego wzoru.',
                      'Keep the assigned colours. Predict whether the board can be completed without the selected single-colour pattern.')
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
                desc = bi('Sprawdź wzory na planszy i znajdź najmniejszy zestaw nadanych kolorów do usunięcia, aby odzyskać możliwość dokończenia.',
                          'Inspect the patterns and find a smallest set of assigned colours to erase so that a completion becomes possible.')
            elif kind == 'proof':
                edges = {e: rng.choice(COLOURS) for e in edge_names(6)}
            elif kind == 'sim':
                moves = safe_sim_opening(rng, k, target)
                title = bi('Sim · ' + label_pl, 'Sim · ' + label_en)
                desc = bi('Czerwony zaczyna. Utworzenie wybranego wzoru we własnym kolorze oznacza przegraną; pełna plansza bez wzoru daje remis.',
                          'Red starts. Creating the selected pattern in your own colour loses; a full board without a pattern is a draw.')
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
            'tasks': tasks, 'metadata': {'generator': 'Ramsey_generator.ipynb', 'generator_version': '1.1',
                'seed': seed, 'generated_targets': list(enabled), 'counts': dict(counts), 'fixed_edges': dict(fixed),
                'pedagogical_difficulty': dict(difficulty), 'ai_level': ai_level,
                'scope': '4–6 labelled vertices; red/blue edges; triangle, noninduced C4 or K4'}}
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
    gen.add_argument('--targets', nargs='+', choices=['triangle','cycle4','clique4'], default=GENERATED_TARGETS)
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
