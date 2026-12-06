"""Independent checks of completeness and game conventions; stdlib only."""
import copy
import itertools
import json
import sys
import tempfile
import unittest
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import graph_generator as gg


def oracle_key(n, edges):
    """Exhaustive relabeling, deliberately independent of the fast generator."""
    return min(tuple(sorted(tuple(sorted((p[a], p[b]))) for a, b in edges))
               for p in itertools.permutations(range(n)))


def oracle_connected(n, edges):
    reached = {0}
    while True:
        larger = reached | {b for a, b in edges if a in reached} | {a for a, b in edges if b in reached}
        if larger == reached:
            return len(reached) == n
        reached = larger


def oracle_signature(n, edges):
    adjacent = [[] for _ in range(n)]
    for i, (a, b) in enumerate(edges):
        adjacent[a].append((b, i))
        adjacent[b].append((a, i))
    paths = defaultdict(set)
    def walk(path, used):
        if used and path[0] != path[-1]:
            seq = tuple(path)
            paths[len(used)].add(min(seq, seq[::-1]))
        for nxt, edge in adjacent[path[-1]]:
            if edge not in used:
                walk(path + [nxt], used | {edge})
    for start in range(n):
        walk([start], set())
    edge_set = {tuple(sorted(e)) for e in edges}
    cycles = 0
    for length in range(3, n + 1):
        for vertices in itertools.combinations(range(n), length):
            first = vertices[0]
            for rest in itertools.permutations(vertices[1:]):
                if rest[0] > rest[-1]:
                    continue
                route = (first,) + rest + (first,)
                if all(tuple(sorted(e)) in edge_set for e in zip(route, route[1:])):
                    cycles += 1
    return tuple(len(paths[k]) for k in range(1, len(edges) + 1)), cycles


class GeneratorTests(unittest.TestCase):
    def test_exact_classes_and_groups_against_labeled_enumeration(self):
        for n, m in [(3, 3), (4, 4), (4, 5), (4, 6), (5, 5), (5, 6)]:
            with self.subTest(n=n, m=m):
                expected = defaultdict(set)
                for edges in itertools.combinations(list(itertools.combinations(range(n), 2)), m):
                    if oracle_connected(n, edges):
                        expected[oracle_signature(n, edges)].add(oracle_key(n, edges))
                deck = gg.generate_deck(n, m)
                self.assertIs(deck['rules']['requires_cycle'], True)
                observed = {}
                all_keys = []
                for card in deck['cards']:
                    signature = (tuple(card['trail_counts']), card['simple_cycle_count'])
                    self.assertNotIn(signature, observed)
                    keys = [oracle_key(n, solution['edges']) for solution in card['solutions']]
                    self.assertEqual(len(keys), len(set(keys)))
                    for solution in card['solutions']:
                        self.assertEqual(oracle_signature(n, solution['edges']), signature)
                    observed[signature] = set(keys)
                    all_keys.extend(keys)
                self.assertEqual(dict(expected), observed)
                self.assertEqual(len(all_keys), len(set(all_keys)))

    def test_internal_enumeration_still_supports_tree_stages(self):
        n, m = 4, 3
        expected = {oracle_key(n, edges)
                    for edges in itertools.combinations(list(itertools.combinations(range(n), 2)), m)
                    if oracle_connected(n, edges)}
        actual = {oracle_key(n, edges) for edges in gg.enumerate_graphs(n, m)}
        self.assertEqual(actual, expected)
        self.assertEqual(len(actual), 2)

    def test_public_generator_rejects_all_tree_parameter_sets(self):
        for n, m in [(1, 0), (2, 1), (3, 2), (4, 3), (5, 4), (9, 8)]:
            with self.subTest(n=n, m=m), self.assertRaisesRegex(ValueError, 'cycle'):
                gg.generate_deck(n, m)

    def test_cycle_contract_is_enforced_by_validation_merge_and_io(self):
        valid = gg.generate_deck(4, 4)
        invalid_targets = []
        missing_rule = copy.deepcopy(valid)
        del missing_rule['rules']['requires_cycle']
        invalid_targets.append(missing_rule)
        no_cycle_count = copy.deepcopy(valid)
        no_cycle_count['cards'][0]['simple_cycle_count'] = 0
        invalid_targets.append(no_cycle_count)
        too_few_edges = copy.deepcopy(valid)
        too_few_edges['cards'][0]['edge_count'] = 3
        invalid_targets.append(too_few_edges)
        for index, bad in enumerate(invalid_targets):
            with self.subTest(case=index):
                with self.assertRaises(ValueError):
                    gg.validate_deck(bad)
                with self.assertRaises(ValueError):
                    gg.merge_decks(valid, bad)
                with tempfile.TemporaryDirectory() as workdir:
                    output = Path(workdir) / 'deck.json'
                    original = json.dumps(valid)
                    for validate in (True, False):
                        output.write_text(original, encoding='utf-8')
                        with self.assertRaises(ValueError):
                            gg.save_deck(bad, output, validate=validate)
                        self.assertEqual(output.read_text(encoding='utf-8'), original)
                        output.write_text(json.dumps(bad), encoding='utf-8')
                        with self.assertRaises(ValueError):
                            gg.load_deck(output, validate=validate)

    def test_repeat_vertices_but_not_edges(self):
        edges = [(0, 1), (0, 2), (1, 2), (2, 3), (3, 4)]
        self.assertEqual(oracle_signature(5, edges), ((5, 6, 4, 4, 2), 1))
        deck = gg.generate_deck(5, 5)
        matching = [c for c in deck['cards'] if c['trail_counts'] == [5, 6, 4, 4, 2]]
        self.assertEqual(len(matching), 1)
        self.assertEqual(len(matching[0]['solutions']), 1)

    def test_merge_is_idempotent(self):
        deck = gg.generate_deck(4, 4)
        merged = gg.merge_decks(copy.deepcopy(deck), copy.deepcopy(deck))
        self.assertEqual(len(merged['cards']), len(deck['cards']))
        self.assertEqual(sorted(len(c['solutions']) for c in merged['cards']),
                         sorted(len(c['solutions']) for c in deck['cards']))

    def test_bad_vertex_or_edge_count_is_rejected(self):
        for n, m in [(0, 0), (4, -1), (4, 2), (4, 7)]:
            with self.subTest(n=n, m=m), self.assertRaises((ValueError, TypeError)):
                gg.generate_deck(n, m)

    def test_work_limit_is_explicit(self):
        with self.assertRaises(gg.GenerationLimitError):
            gg.generate_deck(6, 6, max_candidates=1)
        with self.assertRaises(gg.GenerationLimitError):
            gg.generate_deck(5, 5, max_trail_states=1)

    def test_incomplete_collision_is_detected(self):
        deck = gg.generate_deck(9, 9, include_positions=False)
        card = next(c for c in deck['cards'] if len(c['solutions']) > 1)
        card['solutions'] = card['solutions'][:1]
        card['solution_count'] = 1
        with self.assertRaises(ValueError):
            gg.validate_deck(deck, deep=True, check_completeness=True)

    def test_starter_has_only_complete_cyclic_groups(self):
        starter = gg.load_deck(Path(__file__).resolve().parents[1] / 'graphs.json')
        self.assertEqual(len(starter['cards']), 60)
        self.assertEqual(sum(len(c['solutions']) for c in starter['cards']), 61)
        self.assertEqual(sum(len(c['solutions']) > 1 for c in starter['cards']), 1)
        for card in starter['cards']:
            self.assertGreaterEqual(card['vertex_count'], 3)
            self.assertGreaterEqual(card['edge_count'], card['vertex_count'])
            self.assertGreaterEqual(card['simple_cycle_count'], 1)
        for n, m in [(3, 3), (4, 4), (4, 5), (5, 5), (5, 6), (6, 6)]:
            expected = gg.generate_deck(n, m, include_positions=False)
            observed = [c for c in starter['cards'] if (c['vertex_count'], c['edge_count']) == (n, m)]
            self.assertEqual({gg.card_key(c) for c in observed},
                             {gg.card_key(c) for c in expected['cards']})
        self.assertTrue(gg.validate_deck(starter, deep=True, check_completeness=True)['valid'])


if __name__ == '__main__':
    unittest.main()
