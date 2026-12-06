"""Mathematical regression checks; run: python tests/test_trees.py."""
from pathlib import Path
from copy import deepcopy
import json
import sys
import tempfile
import unittest

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE))
import trees_generator as generator


class TreeTests(unittest.TestCase):
    def test_exact_class_counts_and_relabelling(self):
        trees = generator.enumerate_trees(12)
        self.assertEqual([len(group) for group in trees.values()],
                         [1, 1, 1, 2, 3, 6, 11, 23, 47, 106, 235, 551])
        for n, group in trees.items():
            for edges in group:
                permuted = [[n - 1 - a, n - 1 - b] for a, b in reversed(edges)]
                self.assertEqual(generator.canonical_code(n, edges), generator.canonical_code(n, permuted))
                self.assertEqual(generator.tree_signature(n, edges), generator.tree_signature(n, permuted))
                self.assertEqual(sum(generator.tree_signature(n, edges)[1:]), n * (n - 1) // 2)

    def test_original_catalogue_and_multiple_realizations(self):
        original = json.loads((BASE / 'Game_of_Trees.config.json').read_text(encoding='utf-8'))
        generator.validate_catalogue(original)
        self.assertEqual(len(original['tasks']), 45)
        self.assertTrue(all(row['complete'] for row in generator.audit_completeness(original)))
        extended = generator.generate_catalogue(4, 9)
        self.assertEqual(len(extended['tasks']), 90)
        self.assertEqual(sum(len(task['solutions']) for task in extended['tasks']), 92)
        self.assertTrue(any(len(task['solutions']) == 2 for task in extended['tasks']))
        merged = generator.merge_catalogues(original, extended)
        self.assertEqual(len(merged['tasks']), 90)
        self.assertTrue(all(row['complete'] for row in generator.audit_completeness(merged)))

    def test_bad_signatures_structures_and_atomic_export(self):
        catalogue = generator.catalogue_from_edges(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]])
        for mutate in [
            lambda c: c['tasks'][0]['signature'].__setitem__(5, 2),
            lambda c: c['tasks'][0]['solutions'][0]['edges'].__setitem__(4, [0, 1]),
            lambda c: c['tasks'][0].__setitem__('solutionCount', True),
            lambda c: c['tasks'][0]['solutions'][0]['layout'].__setitem__(0, [float('nan'), 0.5]),
        ]:
            broken = deepcopy(catalogue)
            mutate(broken)
            with self.assertRaises((ValueError, TypeError)):
                generator.validate_catalogue(broken)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'custom.json'
            generator.export_catalogue(catalogue, path)
            before = path.read_bytes()
            with self.assertRaises(FileExistsError):
                generator.export_catalogue(catalogue, path)
            broken = deepcopy(catalogue)
            broken['tasks'][0]['signature'][-1] += 1
            with self.assertRaises(ValueError):
                generator.export_catalogue(broken, path, overwrite=True)
            self.assertEqual(path.read_bytes(), before)


if __name__ == '__main__':
    unittest.main()
