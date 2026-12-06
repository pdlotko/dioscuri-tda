#!/usr/bin/env python3
"""Generate and validate planar minimum-spanning-tree puzzle catalogues.

Python 3.9+; generation, validation and JSON export use the standard library.
Only show_gallery() needs optional matplotlib. Importing this module never
writes files or generates a catalogue. See README_generator_PL.md for examples.
"""

import argparse
import copy
import os
import sys
import tempfile
import itertools
import json
import math
import random
import re
from pathlib import Path

FORMAT_VERSION = 1
MAX_CATALOGUE_BYTES = 5_000_000
GENERATOR_VERSION = "1.0.0"


def integer(value, name, lo=None, hi=None):
    if type(value) is not int or (lo is not None and value < lo) or (hi is not None and value > hi):
        raise ValueError(f'{name}: wymagana liczba całkowita z przedziału {lo}..{hi}.')
    return value


def vertex_id(i):
    """A, B, ..., Z, AA, AB, ...; do 30 wierzchołków potrzebujemy najwyżej AD."""
    out = ''
    while True:
        out = chr(65 + i % 26) + out
        i = i // 26 - 1
        if i < 0:
            return out


class DSU:
    def __init__(self, ids):
        ids = list(ids)
        self.parent = {i: i for i in ids}
        self.rank = {i: 0 for i in ids}
        self.count = len(self.parent)

    def find(self, i):
        if self.parent[i] != i:
            self.parent[i] = self.find(self.parent[i])
        return self.parent[i]

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.rank[a] < self.rank[b]:
            a, b = b, a
        self.parent[b] = a
        if self.rank[a] == self.rank[b]:
            self.rank[a] += 1
        self.count -= 1
        return True


def kruskal(graph, required=()):
    """Dokładne minimum, opcjonalnie zawierające zadany las krawędzi."""
    dsu = DSU(n['id'] for n in graph['nodes'])
    chosen = []
    for i in dict.fromkeys(required):
        edge = graph['edges'][i]
        if not dsu.union(edge['u'], edge['v']):
            raise ValueError('Wymagane krawędzie zawierają cykl.')
        chosen.append(i)
    for i in sorted(range(len(graph['edges'])), key=lambda j: (graph['edges'][j]['w'], j)):
        if i in chosen:
            continue
        edge = graph['edges'][i]
        if dsu.union(edge['u'], edge['v']):
            chosen.append(i)
    if dsu.count != 1:
        raise ValueError('Graf jest niespójny.')
    return chosen, sum(graph['edges'][i]['w'] for i in chosen)


def prim(graph):
    """Niezależne obliczenie minimum; prosta implementacja O(nm)."""
    seen = {graph['nodes'][0]['id']}
    chosen = []
    while len(seen) < len(graph['nodes']):
        candidates = [i for i, e in enumerate(graph['edges']) if (e['u'] in seen) != (e['v'] in seen)]
        if not candidates:
            raise ValueError('Graf jest niespójny.')
        i = min(candidates, key=lambda j: (graph['edges'][j]['w'], j))
        chosen.append(i)
        seen.update([graph['edges'][i]['u'], graph['edges'][i]['v']])
    return chosen, sum(graph['edges'][i]['w'] for i in chosen)


def tree_path(graph, tree, source, target):
    adjacency = {n['id']: [] for n in graph['nodes']}
    for i in tree:
        edge = graph['edges'][i]
        adjacency[edge['u']].append((edge['v'], i))
        adjacency[edge['v']].append((edge['u'], i))
    stack = [(source, None, [])]
    while stack:
        node, parent, path = stack.pop()
        if node == target:
            return path
        stack.extend((other, node, path + [i]) for other, i in adjacency[node] if other != parent)
    raise ValueError('Brak ścieżki w podanym drzewie.')


def is_tree(graph, indices):
    if len(indices) != len(graph['nodes']) - 1 or len(set(indices)) != len(indices):
        return False
    dsu = DSU(n['id'] for n in graph['nodes'])
    for i in indices:
        if type(i) is not int or not 0 <= i < len(graph['edges']):
            return False
        e = graph['edges'][i]
        if not dsu.union(e['u'], e['v']):
            return False
    return dsu.count == 1


def mst_metadata(graph):
    """Koszt, certyfikat jednoznaczności i ewentualne drugie MST."""
    tree, cost = kruskal(graph)
    if prim(graph)[1] != cost:
        raise RuntimeError('Prim i Kruskal nie zgadzają się.')
    alternate = None
    for i, edge in enumerate(graph['edges']):
        if i in tree:
            continue
        path = tree_path(graph, tree, edge['u'], edge['v'])
        maximum = max(graph['edges'][j]['w'] for j in path)
        if edge['w'] < maximum:
            raise RuntimeError('Niepoprawny certyfikat optymalności.')
        if edge['w'] == maximum and alternate is None:
            remove = next(j for j in path if graph['edges'][j]['w'] == maximum)
            alternate = sorted((set(tree) - {remove}) | {i})
            if not is_tree(graph, alternate):
                raise RuntimeError('Niepoprawne alternatywne drzewo.')
            if sum(graph['edges'][j]['w'] for j in alternate) != cost:
                raise RuntimeError('Alternatywne drzewo ma inny koszt.')
    result = {'optimumWeight': cost, 'unique': alternate is None, 'oneMST': tree}
    if alternate is not None:
        result['alternativeMST'] = alternate
    return result


def orientation(a, b, c):
    return (b['x'] - a['x']) * (c['y'] - a['y']) - (b['y'] - a['y']) * (c['x'] - a['x'])


def on_segment(p, a, b):
    return (abs(orientation(a, b, p)) < 1e-7
            and min(a['x'], b['x']) - 1e-7 <= p['x'] <= max(a['x'], b['x']) + 1e-7
            and min(a['y'], b['y']) - 1e-7 <= p['y'] <= max(a['y'], b['y']) + 1e-7)


def segments_intersect(a, b, c, d):
    signs = [orientation(a, b, c), orientation(a, b, d), orientation(c, d, a), orientation(c, d, b)]
    if signs[0] * signs[1] < 0 and signs[2] * signs[3] < 0:
        return True
    return on_segment(c, a, b) or on_segment(d, a, b) or on_segment(a, c, d) or on_segment(b, c, d)


def segment_distance(p, a, b):
    dx, dy = b['x'] - a['x'], b['y'] - a['y']
    t = max(0, min(1, ((p['x'] - a['x']) * dx + (p['y'] - a['y']) * dy) / (dx * dx + dy * dy)))
    return math.hypot(p['x'] - a['x'] - t * dx, p['y'] - a['y'] - t * dy)


def has_node_clearance(nodes, u, v, margin=26):
    return all(segment_distance(p, nodes[u], nodes[v]) >= margin
               for i, p in enumerate(nodes) if i not in (u, v))


def edge_can_be_added(nodes, pairs, u, v):
    """Brak przecięcia i brak trzeciego wierzchołka na nowej krawędzi."""
    a, b = nodes[u], nodes[v]
    if any(on_segment(p, a, b) for i, p in enumerate(nodes) if i not in (u, v)):
        return False
    for x, y in pairs:
        if {u, v} == {x, y}:
            return False
        if {u, v} & {x, y}:
            # Nakładanie współliniowych krawędzi wykrywa test trzeciego wierzchołka.
            continue
        if segments_intersect(a, b, nodes[x], nodes[y]):
            return False
    return True


def geometry_diagnostics(graph):
    """Twarda walidacja geometrii plus miękka informacja o etykietach."""
    nodes, edges = graph['nodes'], graph['edges']
    by_id = {n['id']: n for n in nodes}
    for a, b in itertools.combinations(nodes, 2):
        if math.hypot(a['x'] - b['x'], a['y'] - b['y']) < 42:
            raise ValueError('Wierzchołki są bliżej niż 42 jednostki.')
    for edge in edges:
        a, b = by_id[edge['u']], by_id[edge['v']]
        if any(on_segment(p, a, b) for p in nodes if p['id'] not in (edge['u'], edge['v'])):
            raise ValueError('Krawędź przechodzi przez inny wierzchołek.')
    for e, f in itertools.combinations(edges, 2):
        if {e['u'], e['v']} & {f['u'], f['v']}:
            continue
        if segments_intersect(by_id[e['u']], by_id[e['v']], by_id[f['u']], by_id[f['v']]):
            raise ValueError('Krawędzie przecinają się poza wspólnym końcem.')
    labels = []
    for e in edges:
        a, b = by_id[e['u']], by_id[e['v']]
        x = (a['x'] + b['x']) / 2 + e.get('labelDx', 0)
        y = (a['y'] + b['y']) / 2 + e.get('labelDy', 0)
        half_width = 24.5 if e['w'] >= 100 else 19 if e['w'] >= 10 else 15
        labels.append((x, y, half_width))
    conflicts = 0
    for (x, y, hw), (xx, yy, hh) in itertools.combinations(labels, 2):
        conflicts += abs(x - xx) < hw + hh + 4 and abs(y - yy) < 36
    for x, y, hw in labels:
        conflicts += sum(abs(x - p['x']) < hw + 23 and abs(y - p['y']) < 39 for p in nodes)
    return {'labelConflicts': int(conflicts)}

def bilingual(value, name, limit):
    if not isinstance(value, dict) or any(not isinstance(value.get(lang), str)
            or not value[lang].strip() or len(value[lang]) > limit for lang in ('pl', 'en')):
        raise ValueError(f'{name}: wymagany obiekt z niepustymi napisami pl i en, do {limit} znaków.')


def validate_graph(raw):
    """Zwraca kopię. Dane wejściowe pozostają bez zmian; metadane MST są przeliczane."""
    if not isinstance(raw, dict):
        raise ValueError('Plansza musi być obiektem JSON.')
    graph = copy.deepcopy(raw)
    graph_id = graph.get('id')
    if not isinstance(graph_id, str) or not graph_id.strip() or len(graph_id) > 64 or any(ord(c) < 32 for c in graph_id):
        raise ValueError('ID planszy: niepusty napis do 64 znaków, bez znaków sterujących.')
    integer(graph.get('level'), 'level', 0, 3)
    bilingual(graph.get('name'), 'name', 200)
    for key in ('lesson', 'teacherNote'):
        if key in graph:
            bilingual(graph[key], key, 5000)
    nodes, edges = graph.get('nodes'), graph.get('edges')
    if not isinstance(nodes, list) or not isinstance(edges, list) or not 3 <= len(nodes) <= 30 or not 2 <= len(edges) <= 90:
        raise ValueError('Wymagane 3–30 wierzchołków i 2–90 krawędzi.')
    ids = set()
    for node in nodes:
        if not isinstance(node, dict) or not isinstance(node.get('id'), str) or re.fullmatch(r'[-A-Za-z0-9_]{1,8}', node['id']) is None:
            raise ValueError('Niepoprawne ID wierzchołka.')
        if node['id'] in ids:
            raise ValueError('Powtórzone ID wierzchołka.')
        ids.add(node['id'])
        for field, lo, hi in [('x', 30, 770), ('y', 30, 520)]:
            value = node.get(field)
            if type(value) not in (int, float) or not math.isfinite(value) or not lo <= value <= hi:
                raise ValueError(f'Niepoprawna współrzędna {field}.')
    pairs = set()
    for edge in edges:
        if not isinstance(edge, dict) or edge.get('u') not in ids or edge.get('v') not in ids or edge['u'] == edge['v']:
            raise ValueError('Krawędź musi łączyć dwa różne istniejące wierzchołki.')
        integer(edge.get('w'), 'waga', 1, 999)
        pair = tuple(sorted((edge['u'], edge['v'])))
        if pair in pairs:
            raise ValueError('Powtórzona krawędź, również po odwróceniu końców.')
        pairs.add(pair)
        for field in ('labelDx', 'labelDy'):
            if field in edge and (type(edge[field]) not in (int, float) or not math.isfinite(edge[field]) or abs(edge[field]) > 60):
                raise ValueError('Przesunięcie etykiety musi mieścić się w −60..60.')
    geometry_diagnostics(graph)
    metadata = mst_metadata(graph)
    graph.pop('alternativeMST', None)
    graph.update(metadata)
    return graph


def validate_catalogue(raw):
    if not isinstance(raw, dict) or type(raw.get('version')) is not int or raw['version'] != 1:
        raise ValueError('Katalog musi mieć version: 1.')
    graphs = raw.get('graphs')
    if not isinstance(graphs, list) or not 1 <= len(graphs) <= 500:
        raise ValueError('Katalog musi zawierać 1–500 plansz.')
    defaults = copy.deepcopy(raw.get('defaults', {}))
    if not isinstance(defaults, dict):
        raise ValueError('defaults musi być obiektem.')
    defaults.setdefault('language', 'pl')
    defaults.setdefault('automaticSum', False)
    if defaults['language'] not in ('pl', 'en') or type(defaults['automaticSum']) is not bool:
        raise ValueError('Domyślny język to pl/en; automaticSum to true/false.')
    normalized = [validate_graph(g) for g in graphs]
    ids = [g['id'] for g in normalized]
    if len(ids) != len(set(ids)):
        duplicates = sorted({i for i in ids if ids.count(i) > 1})
        raise ValueError('Kolizja ID plansz: ' + ', '.join(duplicates))
    out = copy.deepcopy(raw)
    out.update({'version': 1, 'defaults': defaults, 'graphs': normalized})
    return out


def load_catalogue(path):
    """Read and validate a catalogue without changing its source file."""
    path = Path(path)
    if path.stat().st_size > MAX_CATALOGUE_BYTES:
        raise ValueError(f'{path}: katalog przekracza limit 5 MB przyjmowany przez grę.')
    data = path.read_bytes()
    if len(data) > MAX_CATALOGUE_BYTES:
        raise ValueError(f'{path}: katalog przekracza limit 5 MB.')
    try:
        raw = json.loads(data.decode('utf-8-sig'))
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise ValueError(f'{path}: niepoprawny plik JSON UTF-8: {error}') from error
    return validate_catalogue(raw)


def merge_catalogues(*catalogues):
    """Łączy kopie; kolizje ID są błędem. Domyślne ustawienia z pierwszego katalogu."""
    if not catalogues:
        raise ValueError('Podaj co najmniej jeden katalog.')
    valid = [validate_catalogue(c) for c in catalogues]
    return validate_catalogue({'version': 1, 'defaults': valid[0]['defaults'],
                               'graphs': [g for c in valid for g in c['graphs']]})


def save_catalogue(catalogue, path, overwrite=False):
    """Validate and atomically save JSON; different existing content needs opt-in.

    An identical file is a no-op. The byte limit matches the browser loader.
    No output is written on validation failure or an overwrite conflict.
    """
    if type(overwrite) is not bool:
        raise ValueError('overwrite musi być True albo False.')
    valid = validate_catalogue(catalogue)
    data = (json.dumps(valid, ensure_ascii=False, indent=2, allow_nan=False) + '\n').encode('utf-8')
    if len(data) > MAX_CATALOGUE_BYTES:
        raise ValueError('Wynik przekracza 5 MB: podziel go na mniejsze katalogi.')
    target = Path(path)
    if target.exists():
        if target.read_bytes() == data:
            return target
        if not overwrite:
            raise FileExistsError(f'{target} już istnieje i ma inną zawartość. Wybierz inny plik lub użyj --overwrite.')
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode='wb', dir=target.parent,
                                         prefix='.' + target.name + '.', suffix='.tmp',
                                         delete=False) as handle:
            temporary = Path(handle.name)
            handle.write(data)
            handle.flush()
            os.fsync(handle.fileno())
        if overwrite:
            os.replace(temporary, target)
        else:
            # A hard link publishes a complete file and refuses to replace an
            # output created by another process after the existence check.
            try:
                os.link(temporary, target)
            except FileExistsError:
                if target.read_bytes() != data:
                    raise FileExistsError(f'{target} powstał w trakcie zapisu; nie został zastąpiony.')
        return target
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def make_nodes(coords):
    return [{'id': vertex_id(i), 'x': round(x, 3), 'y': round(y, 3)} for i, (x, y) in enumerate(coords)]


def trim_connected(nodes, pairs, max_edges, rng):
    """Zachowuje losowe drzewo i dodaje dostępne krawędzie do wskazanego limitu."""
    if max_edges is None:
        max_edges = min(2 * len(nodes), 90)
    integer(max_edges, 'max_edges', len(nodes) - 1, 90)
    order = [pair for pair in pairs if has_node_clearance(nodes, *pair)]
    rng.shuffle(order)
    dsu = DSU(range(len(nodes)))
    tree, remaining = [], []
    for u, v in order:
        (tree if dsu.union(u, v) else remaining).append((u, v))
    if dsu.count != 1:
        raise ValueError('Konstrukcja bazowa jest niespójna.')
    result = tree + remaining[:max(0, max_edges - len(tree))]
    return sorted(result)


def outerplanar_geometry(n, rng, max_edges=None):
    """Wierzchołki na elipsie; brzeg i wachlarz cięciw od jednego punktu."""
    coords = [(400 + 340 * math.cos(2 * math.pi * i / n),
               275 + 220 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    nodes = make_nodes(coords)
    pairs = [(i, i + 1) for i in range(n - 1)] + [(0, n - 1)] + [(0, j) for j in range(2, n - 1)]
    return nodes, trim_connected(nodes, pairs, max_edges, rng), None


def grid_geometry(n, rng, max_edges=None, diagonals=True):
    """Siatka z ewentualnie niepełnym ostatnim wierszem; ≤1 przekątna na komórkę."""
    cols = math.ceil(math.sqrt(n))
    rows = math.ceil(n / cols)
    rc = [(r, c) for r in range(rows) for c in range(cols)][:n]
    index = {pos: i for i, pos in enumerate(rc)}
    if diagonals:
        coords = [(80 + 640 * c / max(1, cols - 1),
                   90 + 380 * r / max(1, rows - 1)) for r, c in rc]
    else:
        # Bez przekątnych rysujemy rzeczywiście kwadratowe, nie prostokątne oczka.
        spacing = min(640 / max(1, cols - 1), 380 / max(1, rows - 1))
        x0, y0 = 400 - spacing * (cols - 1) / 2, 275 - spacing * (rows - 1) / 2
        coords = [(x0 + spacing * c, y0 + spacing * r) for r, c in rc]
    nodes = make_nodes(coords)
    pairs = []
    for r, c in rc:
        for other in [(r, c + 1), (r + 1, c)]:
            if other in index:
                pairs.append((index[r, c], index[other]))
    for r in range(rows - 1) if diagonals else ():
        for c in range(cols - 1):
            alternatives = [((r, c), (r + 1, c + 1)), ((r, c + 1), (r + 1, c))]
            alternatives = [(index[a], index[b]) for a, b in alternatives if a in index and b in index]
            if alternatives:
                pairs.append(rng.choice(alternatives))
    return nodes, trim_connected(nodes, pairs, max_edges, rng), None


def bridge_geometry(n, rng, max_edges=None):
    """Dwa rozłączne wielokąty z cięciwami; jedyna krawędź pomiędzy nimi jest mostem."""
    if n < 6:
        raise ValueError('Dwa osiedla wymagają n ≥ 6: co najmniej 3 punkty w każdym.')
    left, right = n // 2, n - n // 2
    coords, pairs = [], []
    for count, cx, start, offset in [(left, 200, 0, 0), (right, 600, math.pi, left)]:
        coords.extend((cx + 140 * math.cos(start + 2 * math.pi * i / count),
                       275 + 180 * math.sin(start + 2 * math.pi * i / count)) for i in range(count))
        pairs.extend((offset + i, offset + i + 1) for i in range(count - 1))
        pairs.append((offset, offset + count - 1))
        pairs.extend((offset, offset + j) for j in range(2, count - 1))
    bridge = (0, left)
    pairs.append(bridge)
    nodes = make_nodes(coords)
    return nodes, trim_connected(nodes, pairs, max_edges, rng), bridge


def geometry_random(n, rng, max_edges=None):
    """Punkty losowe, geometryczne MST jako szkielet, potem nieprzecinające cięciwy.

    Wagi gry zostaną nadane później: długość użyta przy konstrukcji nie jest
    automatycznie wagą krawędzi w końcowej planszy.
    """
    if max_edges is None:
        max_edges = min(2 * n, 3 * n - 6)
    integer(max_edges, 'max_edges', n - 1, 90)
    coords = []
    for _ in range(20000):
        point = (round(rng.uniform(60, 740), 3), round(rng.uniform(60, 490), 3))
        if all(math.dist(point, old) >= 58 for old in coords):
            coords.append(point)
            if len(coords) == n:
                break
    if len(coords) != n:
        raise ValueError('Nie udało się rozmieścić punktów; użyj innego ziarna.')
    nodes = make_nodes(coords)
    all_pairs = list(itertools.combinations(range(n), 2))
    ordered = sorted(all_pairs, key=lambda p: (math.dist(coords[p[0]], coords[p[1]]), p))
    dsu = DSU(range(n))
    pairs = []
    for u, v in ordered:
        if dsu.union(u, v):
            pairs.append((u, v))
    # Euclidean MST is a noncrossing scaffold; verify the actual coordinates.
    for j, (u, v) in enumerate(pairs):
        if not edge_can_be_added(nodes, pairs[:j], u, v):
            raise ValueError('Nie udało się rozmieścić nieprzecinającego szkieletu.')
    candidates = [p for p in all_pairs if p not in pairs]
    rng.shuffle(candidates)
    candidates.sort(key=lambda p: math.dist(coords[p[0]], coords[p[1]]) * rng.uniform(0.75, 1.25))
    for u, v in candidates:
        if len(pairs) >= min(max_edges, 3 * n - 6):
            break
        if edge_can_be_added(nodes, pairs, u, v) and has_node_clearance(nodes, u, v):
            pairs.append((u, v))
    return nodes, sorted(pairs), None


GEOMETRIES = {'outerplanar': outerplanar_geometry, 'grid': grid_geometry,
              'bridge': bridge_geometry, 'geometry': geometry_random}
FAMILY_NAMES = {
    'outerplanar': {'pl': 'Pierścień z cięciwami', 'en': 'Ring with chords'},
    'grid': {'pl': 'Siatka połączeń', 'en': 'Grid network'},
    'bridge': {'pl': 'Dwa osiedla i most', 'en': 'Two districts and a bridge'},
    'geometry': {'pl': 'Sieć na losowych punktach', 'en': 'Network on random points'}}

def controlled_weights(nodes, pairs, rng, mst_mode, weight_range, bridge=None):
    if mst_mode not in ('unique', 'multiple'):
        raise ValueError('mst_mode musi być unique albo multiple.')
    if not isinstance(weight_range, (tuple, list)) or len(weight_range) != 2:
        raise ValueError('weight_range musi mieć postać (minimum, maksimum).')
    lo, hi = weight_range
    integer(lo, 'minimalna waga', 1, 999)
    integer(hi, 'maksymalna waga', lo, 999)
    edges = [{'u': nodes[u]['id'], 'v': nodes[v]['id'], 'w': 1} for u, v in pairs]
    graph = {'nodes': nodes, 'edges': edges}
    order = list(range(len(pairs)))
    rng.shuffle(order)
    dsu, tree = DSU(range(len(nodes))), []
    for i in order:
        if dsu.union(*pairs[i]):
            tree.append(i)
    chords = [i for i in range(len(pairs)) if i not in tree]
    if mst_mode == 'multiple' and not chords:
        raise ValueError('Wiele MST wymaga co najmniej jednego cyklu; zwiększ MAX_EDGES.')
    bridge_index = pairs.index(tuple(sorted(bridge))) if bridge is not None else None
    internal_hi = hi - 1 if bridge is not None else hi
    if internal_hi < lo:
        raise ValueError('Za wąski zakres wag na most droższy od pozostałych krawędzi.')
    if mst_mode == 'unique' and chords and internal_hi == lo:
        raise ValueError('Jednoznaczne MST w grafie z cyklem wymaga co najmniej 2 dostępnych wag wewnątrz części.')
    tree_hi = internal_hi - 1 if chords and internal_hi > lo else internal_hi
    for i in tree:
        edges[i]['w'] = hi if i == bridge_index else rng.randint(lo, tree_hi)
    equality_edge = rng.choice(chords) if mst_mode == 'multiple' else None
    for i in chords:
        e = edges[i]
        path = tree_path(graph, tree, e['u'], e['v'])
        maximum = max(edges[j]['w'] for j in path)
        if i == equality_edge or maximum == internal_hi:
            edges[i]['w'] = maximum
        else:
            edges[i]['w'] = rng.randint(maximum + 1, internal_hi)
    return edges


def place_weight_labels(graph):
    """Ogranicza kolizje etykiet; nie zmienia geometrii ani wag.

    Dla gęstych plansz nie gwarantuje idealnego składu. Diagnostyka i galeria
    ujawniają pozostałe kolizje, a labelDx/labelDy można poprawić ręcznie.
    """
    by_id = {n['id']: n for n in graph['nodes']}
    placed = []
    edge_order = sorted(graph['edges'], key=lambda e: math.hypot(by_id[e['u']]['x'] - by_id[e['v']]['x'], by_id[e['u']]['y'] - by_id[e['v']]['y']))
    for edge in edge_order:
        a, b = by_id[edge['u']], by_id[edge['v']]
        mx, my = (a['x'] + b['x']) / 2, (a['y'] + b['y']) / 2
        dx, dy = b['x'] - a['x'], b['y'] - a['y']
        length = math.hypot(dx, dy)
        ux, uy, vx, vy = dx / length, dy / length, -dy / length, dx / length
        half_width = 24.5 if edge['w'] >= 100 else 19 if edge['w'] >= 10 else 15
        candidates = [(0, 0)]
        for shift in (16, -16, 28, -28, 42, -42, 55, -55):
            candidates += [(vx * shift, vy * shift), (ux * shift, uy * shift)]
        for normal in (16, -16, 28, -28, 42, -42):
            for tangent in (16, -16, 28, -28):
                candidates.append((vx * normal + ux * tangent, vy * normal + uy * tangent))
        best = None
        for ox, oy in candidates:
            if abs(ox) > 60 or abs(oy) > 60:
                continue
            x, y = mx + ox, my + oy
            if not 28 <= x <= 772 or not 24 <= y <= 526:
                continue
            collisions = sum(abs(x - xx) < half_width + hw + 4 and abs(y - yy) < 36 for xx, yy, hw in placed)
            collisions += sum(abs(x - p['x']) < half_width + 23 and abs(y - p['y']) < 39 for p in graph['nodes'])
            # Prefer keeping the weight close to its edge once collisions match.
            score = collisions * 10000 + math.hypot(ox, oy)
            if best is None or score < best[0]:
                best = (score, ox, oy, x, y)
        if best is None:
            best = (0, 0, 0, mx, my)
        _, ox, oy, x, y = best
        if abs(ox) > 0.005:
            edge['labelDx'] = round(ox, 3)
        if abs(oy) > 0.005:
            edge['labelDy'] = round(oy, 3)
        placed.append((x, y, half_width))
    return graph


def generate_board(family='grid', n=9, seed=1, mst_mode='unique', max_edges=None,
                   weight_range=(1, 20), level=1, graph_id=None, grid_diagonals=True):
    """Główna funkcja jednej planszy. max_edges jest limitem, a nie żądaną równością."""
    integer(n, 'n', 3, 30)
    integer(seed, 'seed')
    integer(level, 'level', 0, 3)
    if family not in GEOMETRIES:
        raise ValueError('Nieznana rodzina: ' + str(family))
    rng = random.Random(seed)
    if type(grid_diagonals) is not bool:
        raise ValueError('grid_diagonals musi być True albo False.')
    if family == 'grid':
        nodes, pairs, bridge = grid_geometry(n, rng, max_edges, diagonals=grid_diagonals)
    else:
        nodes, pairs, bridge = GEOMETRIES[family](n, rng, max_edges)
    pairs = [tuple(sorted(p)) for p in pairs]
    edges = controlled_weights(nodes, pairs, rng, mst_mode, weight_range, bridge)
    mode_name = {'pl': 'jedno optimum' if mst_mode == 'unique' else 'wiele optimów',
                 'en': 'unique minimum' if mst_mode == 'unique' else 'multiple minima'}
    graph = {
        'id': graph_id or f'mst_{seed}_{family}_{mst_mode}', 'level': level,
        'name': {lang: f"{FAMILY_NAMES[family][lang]} · {mode_name[lang]}" for lang in ('pl', 'en')},
        'nodes': nodes, 'edges': edges,
        'lesson': {
            'pl': ('Połącz wszystkie punkty bez cykli, minimalizując sumę wag. '
                   + ('Ta plansza ma jedno MST.' if mst_mode == 'unique' else 'Różne drzewa o tym samym minimalnym koszcie są poprawne.')),
            'en': ('Connect every point without cycles, minimizing the sum of weights. '
                   + ('This board has a unique MST.' if mst_mode == 'unique' else 'Different trees with the same minimum cost are valid.'))},
        'teacherNote': {
            'pl': 'Wagi są umownymi kosztami, niezależnymi od długości na ekranie. Planarność ułatwia odczyt. Poprawnie stosowane algorytmy Kruskala i Prima dają dokładne optimum.'
                  + (' Jedyna krawędź między osiedlami jest mostem i należy do każdego drzewa.' if bridge is not None else ''),
            'en': 'Weights are abstract costs, independent of screen length. Planarity improves readability. Correct Kruskal and Prim algorithms produce an exact optimum.'
                  + (' The sole link between districts is a bridge and belongs to every spanning tree.' if bridge is not None else '')}}
    graph = validate_graph(place_weight_labels(graph))
    if graph['unique'] != (mst_mode == 'unique'):
        raise RuntimeError('Wynik nie spełnia żądanego warunku unique/multiple.')
    return graph

def generate_catalogue(seed=20261129, n_graphs=16, max_vertices=16, max_edges=32,
                       weight_range=(1, 20), levels=(0, 1, 2, 3),
                       modes=('unique', 'multiple'), grid_diagonals=True,
                       families=('outerplanar', 'grid', 'bridge', 'geometry')):
    """Create a deterministic catalogue; vertex and edge counts are upper limits.

    Families, levels and modes are cycled in the supplied order. The four levels
    normally target 5–6, 7–9, 10–12 and 13–max_vertices vertices; small limits may
    reduce these ranges. A bridge needs >=6 vertices, and multiple MSTs require
    a cycle (>=n edges; a grid without diagonals also needs >=4 vertices).
    """
    integer(seed, 'seed')
    integer(n_graphs, 'n_graphs', 1, 500)
    integer(max_vertices, 'max_vertices', 3, 30)
    integer(max_edges, 'max_edges', 2, 90)
    if type(grid_diagonals) is not bool:
        raise ValueError('grid_diagonals musi być True albo False.')
    if not isinstance(levels, (tuple, list)) or not levels or len(levels) != len(set(levels)):
        raise ValueError('levels: niepusta lista różnych poziomów.')
    for level in levels:
        integer(level, 'poziom', 0, 3)
    if not isinstance(modes, (tuple, list)) or not modes or len(modes) != len(set(modes)) or any(mode not in ('unique', 'multiple') for mode in modes):
        raise ValueError('modes: lista różnych wartości unique i/lub multiple.')
    if not isinstance(families, (tuple, list)) or not families or len(families) != len(set(families)) or any(f not in GEOMETRIES for f in families):
        raise ValueError('families: niepusta lista różnych nazw: ' + ', '.join(GEOMETRIES))
    if not isinstance(weight_range, (tuple, list)) or len(weight_range) != 2:
        raise ValueError('weight_range musi mieć postać (minimum, maksimum).')
    integer(weight_range[0], 'minimalna waga', 1, 999)
    integer(weight_range[1], 'maksymalna waga', weight_range[0], 999)
    rng = random.Random(seed)
    ranges = [(5, 6), (7, 9), (10, 12), (13, max_vertices)]
    graphs = []
    for i in range(n_graphs):
        level = levels[i % len(levels)]
        family = families[(i // len(levels) + i % len(levels)) % len(families)]
        mode = modes[(i // len(levels)) % len(modes)]
        minimum = 6 if family == 'bridge' else 4 if family == 'grid' and not grid_diagonals and mode == 'multiple' else 3
        low, high = ranges[level]
        high = min(high, max_vertices, max_edges if mode == 'multiple' else max_edges + 1)
        if high < minimum:
            raise ValueError(f'Rodzina {family}, tryb {mode}: limity nie pozwalają na co najmniej {minimum} wierzchołków i wymaganą liczbę krawędzi.')
        low = max(minimum, min(low, high))
        n = rng.randint(low, high)
        # Random geometric samples can occasionally have no acceptable chord.
        # Retry only that construction failure, deterministically from the seed.
        for attempt in range(50):
            board_seed = rng.randrange(2**31)
            try:
                graph = generate_board(family=family, n=n, seed=board_seed, mst_mode=mode,
                                       max_edges=max_edges, weight_range=weight_range, level=level,
                                       grid_diagonals=grid_diagonals,
                                       graph_id=f'mst_{seed}_{i:03d}_{family}_{mode}')
                break
            except ValueError as error:
                retry = family == 'geometry' and ('Wiele MST wymaga' in str(error) or 'Nie udało się rozmieścić' in str(error))
                if not retry or attempt == 49:
                    raise ValueError(f'Plansza {i + 1} ({family}, {mode}): {error}') from error
        graphs.append(graph)
    return validate_catalogue({'version': 1, 'defaults': {'language': 'pl', 'automaticSum': False}, 'graphs': graphs})


def teaching_examples():
    """Cztery jawne przykłady o znanej interpretacji, bez losowania wag."""
    def board(gid, level, names, coords, triples, lesson):
        nodes = make_nodes(coords)
        return validate_graph(place_weight_labels({'id': gid, 'level': level, 'name': dict(zip(('pl','en'), names)),
            'lesson': dict(zip(('pl','en'), lesson)), 'nodes': nodes,
            'edges': [{'u': vertex_id(u), 'v': vertex_id(v), 'w': w} for u,v,w in triples]}))
    ring_coords = [(100,270),(260,90),(600,90),(700,300),(390,450)]
    examples = [
        board('demo_cycle', 0, ('Usuń najdroższą krawędź cyklu','Remove the heaviest cycle edge'), ring_coords,
              [(0,1,2),(1,2,3),(2,3,4),(3,4,5),(4,0,9)],
              ('Z cyklu usuń krawędź o wadze 9. Optimum wynosi 14.', 'Remove weight 9 from the cycle. The optimum is 14.')),
        board('demo_equal_cycle', 1, ('Cztery równoważne drzewa','Four equivalent trees'),
              [(120,100),(680,100),(680,450),(120,450)], [(0,1,3),(1,2,3),(2,3,3),(3,0,3)],
              ('Każde usunięcie jednej krawędzi daje optimum o koszcie 9.', 'Omitting any one edge gives an optimum of cost 9.')),
        board('demo_bridge', 1, ('Drogi most jest obowiązkowy','The expensive bridge is mandatory'),
              [(80,100),(80,430),(290,265),(510,265),(720,100),(720,430)],
              [(0,1,4),(0,2,2),(1,2,5),(2,3,14),(3,4,3),(3,5,6),(4,5,7)],
              ('Most o wadze 14 musi zostać. Optimum wynosi 29.', 'The weight-14 bridge must stay. The optimum is 29.')),
        board('demo_cost_not_length', 2, ('Koszt nie jest długością','Cost is not length'),
              [(80,120),(400,120),(720,120),(80,440),(400,440),(720,440)],
              [(0,1,8),(1,2,2),(3,4,4),(4,5,7),(0,3,3),(1,4,9),(2,5,6),(0,4,1),(1,5,5)],
              ('Dłuższa przekątna może być tańsza. Optimum wynosi 18.', 'A longer diagonal can cost less. The optimum is 18.'))]
    assert [g['optimumWeight'] for g in examples] == [14, 9, 29, 18]
    return {'version': 1, 'defaults': {'language': 'pl', 'automaticSum': False}, 'graphs': examples}


def summary_table(catalogue):
    print(f"{'ID':52} {'poz.':>4} {'n':>3} {'m':>3} {'minimum':>8} {'jedyne':>7} {'etykiety*':>10}")
    print('-' * 97)
    for graph in catalogue['graphs']:
        diagnostic = geometry_diagnostics(graph)
        print(f"{graph['id'][:52]:52} {graph['level']:4d} {len(graph['nodes']):3d} {len(graph['edges']):3d} "
              f"{graph['optimumWeight']:8d} {'tak' if graph['unique'] else 'nie':>7} {diagnostic['labelConflicts']:10d}")
    print('* Liczba wykrytych bliskości etykiet; nie wpływa na poprawność matematyczną. Obejrzyj galerię.')


def show_gallery(catalogue, show_mst=False, per_figure=4):
    try:
        import matplotlib.pyplot as plt
    except ImportError:
        print('Podgląd wymaga opcjonalnego matplotlib. Generowanie, walidacja i eksport działają bez niego.')
        return
    graphs = catalogue['graphs']
    for start in range(0, len(graphs), per_figure):
        batch = graphs[start:start+per_figure]
        cols = min(2, len(batch))
        rows = math.ceil(len(batch) / cols)
        fig, axes = plt.subplots(rows, cols, figsize=(7.2 * cols, 5.1 * rows), squeeze=False)
        for ax, graph in zip(axes.flat, batch):
            by_id = {n['id']: n for n in graph['nodes']}
            selected = set(graph['oneMST']) if show_mst else set()
            for i, e in enumerate(graph['edges']):
                a, b = by_id[e['u']], by_id[e['v']]
                ax.plot([a['x'], b['x']], [a['y'], b['y']], color='#087e7b' if i in selected else '#96aeb9',
                        lw=2.7 if i in selected else 1.3, zorder=1)
                x=(a['x']+b['x'])/2+e.get('labelDx',0); y=(a['y']+b['y'])/2+e.get('labelDy',0)
                ax.text(x,y,str(e['w']),ha='center',va='center',fontsize=8.5,color='#173442',zorder=3,
                        bbox={'boxstyle':'round,pad=.16','facecolor':'white','edgecolor':'#c5d3da','linewidth':.5})
            for n in graph['nodes']:
                ax.scatter(n['x'],n['y'],s=250,color='white',edgecolors='#173442',linewidths=1.4,zorder=4)
                ax.text(n['x'],n['y'],n['id'],ha='center',va='center',fontsize=8.5,color='#173442',zorder=5)
            subtitle = f"poziom {graph['level']} · n={len(graph['nodes'])}, m={len(graph['edges'])} · minimum={graph['optimumWeight']}"
            ax.set_title(graph['name']['pl']+'\n'+subtitle,fontsize=11,color='#173442',pad=10)
            ax.set(xlim=(0,800),ylim=(550,0),aspect='equal'); ax.axis('off')
        for ax in list(axes.flat)[len(batch):]:
            ax.axis('off')
        fig.tight_layout()
        plt.show()

def run_self_checks():
    count = 0
    def must_fail(call):
        try:
            call()
        except (ValueError, FileExistsError):
            return
        raise AssertionError('Oczekiwano odrzucenia błędnego przypadku.')
    # Granice rozmiaru, cztery konstrukcje, oba rodzaje optimum.
    for family in GEOMETRIES:
        for n in ([6, 30] if family == 'bridge' else [3, 6, 30]):
            for mode in ('unique', 'multiple'):
                graph = generate_board(family,n,seed=913+n,mst_mode=mode,max_edges=min(2*n,90),weight_range=(1,999))
                assert graph['unique'] == (mode == 'unique')
                assert len(graph['edges']) <= 3*n-6
                count += 1
    square = generate_board('grid',9,7,'unique',max_edges=12,grid_diagonals=False)
    assert len(square['edges']) == 12
    position = {node['id']: node for node in square['nodes']}
    assert all(position[e['u']]['x'] == position[e['v']]['x'] or position[e['u']]['y'] == position[e['v']]['y'] for e in square['edges'])
    assert not generate_board('grid',4,7,'multiple',max_edges=4,grid_diagonals=False)['unique']
    count += 2
    a = generate_catalogue(seed=47,n_graphs=8)
    b = generate_catalogue(seed=47,n_graphs=8)
    assert json.dumps(a,sort_keys=True) == json.dumps(b,sort_keys=True)
    count += 1
    # Powtarzanie wag nie wyklucza jednego MST; wszystkie wagi równe pozwalają na remisy.
    assert generate_board('grid',9,3,'unique',weight_range=(5,6))['unique']
    assert not generate_board('grid',9,3,'multiple',weight_range=(5,5))['unique']
    must_fail(lambda: generate_board('grid',9,3,'unique',weight_range=(5,5)))
    must_fail(lambda: generate_board('grid',9,3,'multiple',max_edges=8))
    must_fail(lambda: generate_board('grid',9,3,max_edges=7))
    must_fail(lambda: generate_board('bridge',5,3))
    count += 6
    cases = teaching_examples()
    old = copy.deepcopy(cases)
    must_fail(lambda: merge_catalogues(cases,cases))
    assert cases == old
    combined = merge_catalogues(a,cases)
    assert len(combined['graphs']) == 12
    count += 2
    base = copy.deepcopy(cases['graphs'][0])
    for bad in [-1,0,1000,float('nan'),float('inf'),1.5,True,'3']:
        g=copy.deepcopy(base);g['edges'][0]['w']=bad
        must_fail(lambda g=g: validate_graph(g));count+=1
    g=copy.deepcopy(base);g['edges'].append(dict(g['edges'][0]));must_fail(lambda:validate_graph(g));count+=1
    cross = {'id':'cross','level':0,'name':{'pl':'test','en':'test'},
             'nodes':make_nodes([(100,100),(400,100),(400,400),(100,400)]),
             'edges':[{'u':'A','v':'B','w':1},{'u':'A','v':'C','w':2},{'u':'B','v':'D','w':3}]}
    must_fail(lambda:validate_graph(cross));count+=1
    overlap={'id':'overlap','level':0,'name':{'pl':'test','en':'test'},
             'nodes':make_nodes([(100,100),(300,100),(500,100)]),
             'edges':[{'u':'A','v':'B','w':1},{'u':'A','v':'C','w':2}]}
    must_fail(lambda:validate_graph(overlap));count+=1
    # Metadane z pliku nie są prawdą: zostają zastąpione wynikiem obliczeń.
    stale=copy.deepcopy(base);stale['optimumWeight']=-999;stale['unique']=False
    checked=validate_graph(stale);assert checked['optimumWeight']==14 and checked['unique'];assert stale['optimumWeight']==-999
    count+=1
    print(f'Kontrole zakończone: {count} przypadków. Geometria, spójność, Prim/Kruskal, remisy, granice i scalanie poprawne.')
    return count


def main(argv=None):
    """Command-line interface. Return 0 on success; argparse reports input errors."""
    parser = argparse.ArgumentParser(
        description='Generuj planarne plansze MST zgodne z grą MST.html (Python 3.9+, bez zależności).',
        formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    parser.add_argument('--version', action='version', version='mst_generator ' + GENERATOR_VERSION)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--validate', metavar='JSON', type=Path, help='Sprawdź istniejący katalog; nie generuj i nie zapisuj pliku.')
    mode.add_argument('--self-check', action='store_true', help='Uruchom wbudowane kontrole i zakończ.')
    parser.add_argument('--seed', type=int, default=20261129, help='Ziarno odtwarzalnego losowania.')
    parser.add_argument('--count', '--n-graphs', dest='n_graphs', type=int, default=16, help='Liczba nowych plansz (1–500).')
    parser.add_argument('--max-vertices', type=int, default=16, help='Górny limit liczby wierzchołków (3–30).')
    parser.add_argument('--max-edges', type=int, default=32, help='Górny limit liczby krawędzi (2–90).')
    parser.add_argument('--weights', type=int, nargs=2, default=(1, 20), metavar=('MIN', 'MAX'), help='Dodatnie wagi całkowite, oba końce zakresu włącznie.')
    parser.add_argument('--levels', type=int, nargs='+', choices=range(4), default=[0, 1, 2, 3], help='Poziomy trudności.')
    parser.add_argument('--families', nargs='+', choices=list(GEOMETRIES), default=list(GEOMETRIES), help='Rodziny konstrukcji.')
    parser.add_argument('--modes', nargs='+', choices=['unique', 'multiple'], default=['unique', 'multiple'], help='Żądany rodzaj optimum.')
    parser.add_argument('--no-diagonals', action='store_false', dest='grid_diagonals', help='Siatki bez przekątnych.')
    parser.add_argument('--include-teaching-examples', action='store_true', help='Dołącz cztery jawne przykłady dydaktyczne.')
    parser.add_argument('--language', choices=['pl', 'en'], default='pl', help='Początkowy język nowego katalogu.')
    parser.add_argument('--automatic-sum', action='store_true', help='Włącz automatyczne sumowanie jako ustawienie początkowe.')
    parser.add_argument('--merge', type=Path, action='append', default=[], metavar='JSON', help='Dołącz istniejący katalog; można powtórzyć. Ustawienia są brane z pierwszego wejścia.')
    parser.add_argument('--output', type=Path, default=Path('generated_catalogues/MST_generated.config.json'), help='Plik wynikowy; ścieżka względem bieżącego katalogu.')
    parser.add_argument('--overwrite', action='store_true', help='Zezwól na zastąpienie innej zawartości pliku wynikowego.')
    parser.add_argument('--summary', action='store_true', help='Wypisz tabelę plansz, kosztów i jednoznaczności.')
    args = parser.parse_args(argv)
    try:
        if args.self_check:
            if not __debug__:
                raise ValueError('Kontrole uruchamiaj bez opcji optymalizacji Python -O.')
            run_self_checks()
            return 0
        if args.validate:
            catalogue = load_catalogue(args.validate)
            print(f'Poprawny katalog: {args.validate} ({len(catalogue["graphs"])} plansz).')
            if args.summary:
                summary_table(catalogue)
            return 0
        for source in args.merge:
            same = source.resolve() == args.output.resolve()
            if source.exists() and args.output.exists():
                same = same or source.samefile(args.output)
            if same:
                raise ValueError('Źródło scalania i wynik muszą być różnymi plikami, także przy --overwrite.')
        catalogue = generate_catalogue(
            seed=args.seed, n_graphs=args.n_graphs, max_vertices=args.max_vertices,
            max_edges=args.max_edges, weight_range=args.weights, levels=args.levels,
            modes=args.modes, families=args.families, grid_diagonals=args.grid_diagonals)
        catalogue['defaults'] = {'language': args.language, 'automaticSum': args.automatic_sum}
        if args.include_teaching_examples:
            catalogue = merge_catalogues(catalogue, teaching_examples())
        if args.merge:
            catalogue = merge_catalogues(*(load_catalogue(path) for path in args.merge), catalogue)
        saved = save_catalogue(catalogue, args.output, overwrite=args.overwrite)
        print(f'Zapisano/sprawdzono {len(catalogue["graphs"])} plansz: {saved}')
        if args.summary:
            summary_table(catalogue)
        return 0
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    sys.exit(main())
