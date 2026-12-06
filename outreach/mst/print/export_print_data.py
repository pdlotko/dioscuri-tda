#!/usr/bin/env python3
"""Export reproducible MST card data from the published catalogue (stdlib only).

Default input: ../MST.config.json. Default output: MST_print.json.
The solution is recomputed, not copied from the catalogue's cached metadata.
Kruskal, Prim, edge-exclusion checks and exact MST counting are cross-checked;
small cases are also checked by enumerating every possible spanning tree.
"""

from __future__ import annotations

import argparse
from collections import defaultdict
from copy import deepcopy
from hashlib import sha256
import heapq
from itertools import combinations, groupby
import json
import math
import os
from pathlib import Path
import tempfile


HERE = Path(__file__).resolve().parent
DEFAULT_SOURCE = HERE.parent / 'MST.config.json'
DEFAULT_OUTPUT = HERE / 'MST_print.json'
ENUMERATION_LIMIT = 100_000


class DisjointSets:
    def __init__(self, size):
        self.parent = list(range(size))
        self.size = [1] * size

    def find(self, value):
        while value != self.parent[value]:
            self.parent[value] = self.parent[self.parent[value]]
            value = self.parent[value]
        return value

    def join(self, left, right):
        left, right = self.find(left), self.find(right)
        if left == right:
            return False
        if self.size[left] < self.size[right]:
            left, right = right, left
        self.parent[right] = left
        self.size[left] += self.size[right]
        return True


def graph_values(graph):
    """Validate the printable graph while retaining its original coordinates."""
    if not isinstance(graph, dict):
        raise ValueError('Each graph must be an object.')
    nodes, edges = graph.get('nodes'), graph.get('edges')
    if not isinstance(nodes, list) or not 2 <= len(nodes) <= 64:
        raise ValueError('A print graph needs 2–64 vertices.')
    if not isinstance(edges, list) or not len(nodes)-1 <= len(edges) <= len(nodes)*(len(nodes)-1)//2:
        raise ValueError('Invalid number of edges for a connected simple graph.')
    identifiers = []
    for node in nodes:
        if not isinstance(node, dict) or not isinstance(node.get('id'), str) or not node['id']:
            raise ValueError('A vertex needs a nonempty string id.')
        for field in ('x', 'y'):
            value = node.get(field)
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
                raise ValueError('Vertex coordinates must be finite numbers.')
        identifiers.append(node['id'])
    if len(set(identifiers)) != len(identifiers):
        raise ValueError('Duplicate vertex id.')
    index = {name: i for i, name in enumerate(identifiers)}
    values, pairs = [], set()
    for edge in edges:
        if not isinstance(edge, dict) or edge.get('u') not in index or edge.get('v') not in index:
            raise ValueError('Every edge must reference existing vertices.')
        left, right, weight = index[edge['u']], index[edge['v']], edge.get('w')
        pair = tuple(sorted((left, right)))
        if left == right or pair in pairs:
            raise ValueError('Loops and duplicate edges are not supported.')
        if isinstance(weight, bool) or not isinstance(weight, int) or weight <= 0:
            raise ValueError('Costs must be positive integers.')
        pairs.add(pair)
        values.append((left, right, weight))
    return len(nodes), values


def kruskal(n, edges, excluded=None):
    """Return (cost, original edge indices), or None for a disconnected graph."""
    sets, selected, total = DisjointSets(n), [], 0
    for index in sorted(range(len(edges)), key=lambda i: (edges[i][2], i)):
        if index == excluded:
            continue
        left, right, cost = edges[index]
        if sets.join(left, right):
            selected.append(index)
            total += cost
            if len(selected) == n-1:
                return total, sorted(selected)
    return None


def prim(n, edges):
    """Independent frontier/priority-queue implementation; no union-find."""
    adjacent = [[] for _ in range(n)]
    for index, (left, right, weight) in enumerate(edges):
        adjacent[left].append((weight, right, index))
        adjacent[right].append((weight, left, index))
    reached, frontier, selected, total = {0}, list(adjacent[0]), [], 0
    heapq.heapify(frontier)
    while frontier and len(reached) < n:
        weight, destination, index = heapq.heappop(frontier)
        if destination in reached:
            continue
        reached.add(destination)
        selected.append(index)
        total += weight
        for record in adjacent[destination]:
            if record[1] not in reached:
                heapq.heappush(frontier, record)
    return (total, sorted(selected)) if len(reached) == n else None


def tree_cost(n, edges, selected):
    """Check a proposed tree by a graph traversal, independently of Kruskal."""
    if len(selected) != n-1 or len(set(selected)) != len(selected):
        return None
    adjacent = [[] for _ in range(n)]
    total = 0
    for index in selected:
        if isinstance(index, bool) or not isinstance(index, int) or not 0 <= index < len(edges):
            return None
        left, right, weight = edges[index]
        adjacent[left].append(right)
        adjacent[right].append(left)
        total += weight
    reached, pending = {0}, [0]
    while pending:
        for destination in adjacent[pending.pop()]:
            if destination not in reached:
                reached.add(destination)
                pending.append(destination)
    return total if len(reached) == n else None


def determinant(matrix):
    """Exact integer determinant using fraction-free Bareiss elimination."""
    if not matrix:
        return 1
    values = [list(row) for row in matrix]
    size, previous, sign = len(values), 1, 1
    for pivot_index in range(size-1):
        if values[pivot_index][pivot_index] == 0:
            replacement = next((i for i in range(pivot_index+1, size)
                                if values[i][pivot_index]), None)
            if replacement is None:
                return 0
            values[pivot_index], values[replacement] = values[replacement], values[pivot_index]
            sign *= -1
        pivot = values[pivot_index][pivot_index]
        for i in range(pivot_index+1, size):
            for j in range(pivot_index+1, size):
                numerator = values[i][j]*pivot - values[i][pivot_index]*values[pivot_index][j]
                if numerator % previous:
                    raise ArithmeticError('Nonintegral Bareiss step.')
                values[i][j] = numerator // previous
            values[i][pivot_index] = 0
        previous = pivot
    return sign * values[-1][-1]


def count_minimum_trees(n, edges):
    """Exact number of MSTs, using equal-weight contractions and matrix trees.

    Lower-weight components are contracted before processing the next weight.
    Each connected block of the resulting multigraph needs an arbitrary
    spanning tree; a Laplacian cofactor counts these choices exactly. Parallel
    edges after contraction retain their multiplicity. Choices multiply.
    """
    sets, count = DisjointSets(n), 1
    ordered = sorted(edges, key=lambda edge: edge[2])
    for _, group in groupby(ordered, key=lambda edge: edge[2]):
        batch = list(group)
        candidates, adjacent = [], defaultdict(set)
        for left, right, _ in batch:
            left, right = sets.find(left), sets.find(right)
            if left != right:
                candidates.append((left, right))
                adjacent[left].add(right)
                adjacent[right].add(left)
        remaining = set(adjacent)
        while remaining:
            first = min(remaining)
            block, pending = {first}, [first]
            while pending:
                for destination in adjacent[pending.pop()]:
                    if destination not in block:
                        block.add(destination)
                        pending.append(destination)
            remaining.difference_update(block)
            local = {vertex: i for i, vertex in enumerate(sorted(block))}
            laplacian = [[0] * len(block) for _ in block]
            for left, right in candidates:
                if left not in block:
                    continue
                i, j = local[left], local[right]
                laplacian[i][i] += 1
                laplacian[j][j] += 1
                laplacian[i][j] -= 1
                laplacian[j][i] -= 1
            ways = determinant([row[1:] for row in laplacian[1:]])
            if ways < 1:
                raise ArithmeticError('A connected weight block has no spanning tree.')
            count *= ways
        for left, right, _ in batch:
            sets.join(left, right)
    return count if len({sets.find(i) for i in range(n)}) == 1 else 0


def enumerate_trees(n, edges):
    """Enumerate all edge subsets of size n-1; used only within a small budget."""
    best, count = None, 0
    for indices in combinations(range(len(edges)), n-1):
        cost = tree_cost(n, edges, indices)
        if cost is not None:
            if best is None or cost < best:
                best, count = cost, 1
            elif cost == best:
                count += 1
    return best, count


def audit_graph(graph):
    """Recompute the answer and check all available independent evidence."""
    n, edges = graph_values(graph)
    answer, second = kruskal(n, edges), prim(n, edges)
    if answer is None or second is None:
        raise ValueError('The graph is disconnected.')
    minimum, selected = answer
    if second[0] != minimum or tree_cost(n, edges, selected) != minimum:
        raise AssertionError('Kruskal, Prim or tree validation disagree.')
    if tree_cost(n, edges, second[1]) != minimum:
        raise AssertionError('Prim returned an invalid tree.')
    count = count_minimum_trees(n, edges)
    unique = count == 1
    alternative_exists = any(
        result is not None and result[0] == minimum
        for index in selected
        for result in [kruskal(n, edges, excluded=index)]
    )
    if unique == alternative_exists:
        raise AssertionError('Exact counting and edge-exclusion uniqueness disagree.')
    if 'optimumWeight' in graph and graph['optimumWeight'] != minimum:
        raise ValueError('The source optimumWeight is incorrect: ' + str(graph.get('id')))
    if 'unique' in graph and graph['unique'] != unique:
        raise ValueError('The source uniqueness flag is incorrect: ' + str(graph.get('id')))
    if 'oneMST' in graph and tree_cost(n, edges, graph['oneMST']) != minimum:
        raise ValueError('The source oneMST is invalid: ' + str(graph.get('id')))
    if 'alternativeMST' in graph:
        alternative = graph['alternativeMST']
        if (unique or tree_cost(n, edges, alternative) != minimum
                or set(alternative) == set(graph.get('oneMST', selected))):
            raise ValueError('The source alternativeMST is invalid: ' + str(graph.get('id')))
    subsets = math.comb(len(edges), n-1)
    enumerated = subsets <= ENUMERATION_LIMIT
    if enumerated and enumerate_trees(n, edges) != (minimum, count):
        raise AssertionError('Full tree enumeration disagrees with the algorithms.')
    return {'minimumCost': minimum, 'solutionEdgeIndices': selected,
            'solutionCount': count, 'unique': unique,
            'candidateSubsets': subsets, 'fullEnumeration': enumerated}


def build_print_data(source=DEFAULT_SOURCE):
    """Return (printable JSON object, verification report), without writing."""
    source = Path(source).resolve()
    raw = source.read_bytes()
    catalogue = json.loads(raw.decode('utf-8-sig'))
    graphs = catalogue.get('graphs')
    if catalogue.get('version') != 1 or not isinstance(graphs, list) or not graphs:
        raise ValueError('Expected an MST version-1 catalogue with nonempty graphs.')
    cards, reports, seen = [], [], set()
    for number, graph in enumerate(graphs, 1):
        graph_id = graph.get('id')
        if not isinstance(graph_id, str) or not graph_id or graph_id in seen:
            raise ValueError('Graph identifiers must be nonempty and unique.')
        seen.add(graph_id)
        title = graph.get('name')
        if not isinstance(title, dict) or any(not isinstance(title.get(lang), str) or not title[lang].strip()
                                              for lang in ('pl', 'en')):
            raise ValueError('Each printed card needs Polish and English titles.')
        if isinstance(graph.get('level'), bool) or not isinstance(graph.get('level'), int) or not 0 <= graph['level'] <= 3:
            raise ValueError('The level must be an integer from 0 to 3.')
        check = audit_graph(graph)
        card = {'number': number, 'code': f'MST-{number:02d}', 'graphId': graph_id,
                'title': deepcopy(title), 'level': graph['level'],
                'nodes': deepcopy(graph['nodes']), 'edges': deepcopy(graph['edges']),
                'solutionEdgeIndices': check['solutionEdgeIndices'],
                'minimumCost': check['minimumCost'], 'solutionCount': check['solutionCount'],
                'unique': check['unique']}
        cards.append(card)
        reports.append({'code': card['code'], 'graphId': graph_id, **check})
    source_name = '../MST.config.json' if source == DEFAULT_SOURCE.resolve() else source.name
    data = {'version': 1, 'source': {'file': source_name, 'sha256': sha256(raw).hexdigest()},
            'cards': cards}
    return data, reports


def write_json(data, output):
    """Atomically replace only the generated print-data file."""
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=output.parent,
                                         prefix='.'+output.name+'.', suffix='.tmp', delete=False) as handle:
            temporary = Path(handle.name)
            json.dump(data, handle, ensure_ascii=False, indent=2, allow_nan=False)
            handle.write('\n')
        os.replace(temporary, output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def self_check():
    """Small independent count fixtures, including contraction parallel edges."""
    cases = [
        (3, [(0,1,1), (1,2,1), (0,2,1)], 2, 3),
        (3, [(0,1,1), (0,2,2), (1,2,2)], 3, 2),
        (4, [(0,1,1), (1,2,1), (2,3,1), (3,0,1)], 3, 4),
    ]
    for n in range(3, 7):
        cases.append((n, [(i,j,1) for i,j in combinations(range(n),2)], n-1, n**(n-2)))
    for n, edges, minimum, count in cases:
        assert kruskal(n, edges)[0] == prim(n, edges)[0] == minimum
        assert count_minimum_trees(n, edges) == count
        assert enumerate_trees(n, edges) == (minimum, count)
    return len(cases)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=DEFAULT_SOURCE)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument('--check', action='store_true', help='Verify an existing output without replacing it.')
    parser.add_argument('--self-check', action='store_true', help='Also run small independent counting fixtures.')
    args = parser.parse_args(argv)
    if args.source.resolve() == args.output.resolve():
        parser.error('Input and output must be different files.')
    if args.self_check:
        print(f'Self-check fixtures: {self_check()}')
    data, reports = build_print_data(args.source)
    if args.check:
        if json.loads(args.output.read_text(encoding='utf-8')) != data:
            raise ValueError('The existing print data differs from the recomputed catalogue.')
    else:
        write_json(data, args.output)
    print(('Verified' if args.check else 'Written') + ': ' + str(args.output.resolve()))
    for item in reports:
        print(f"{item['code']}  cost={item['minimumCost']:3d}  MSTs={item['solutionCount']:4d}"
              f"  unique={str(item['unique']):5s}  full_enumeration={item['fullEnumeration']}")


if __name__ == '__main__':
    main()
