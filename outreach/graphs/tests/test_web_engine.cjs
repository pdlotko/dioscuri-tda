/* Independent checks for the browser/worker engine. Run: node --test this-file */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const enginePath = path.join(__dirname, "..", "graph_engine.js");
const engine = require(enginePath);
const rawDeck = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "graphs.json"), "utf8"));
const clone = value => JSON.parse(JSON.stringify(value));

function oracle(n, edges) {
  // Explicit traversal sequences, not the engine's used-edge-state DP.
  const adjacent = Array.from({ length: n }, () => []);
  edges.forEach(([a, b], i) => { adjacent[a].push([b, i]); adjacent[b].push([a, i]); });
  const trails = Array.from({ length: edges.length }, () => new Set());
  const cycles = new Set();
  function walk(route, used) {
    if (used.size && route[0] !== route.at(-1)) {
      const forwards = route.join(","), backwards = [...route].reverse().join(",");
      trails[used.size - 1].add(forwards < backwards ? forwards : backwards);
    }
    for (const [next, edge] of adjacent[route.at(-1)]) {
      if (!used.has(edge)) walk([...route, next], new Set([...used, edge]));
    }
  }
  function cycleKey(route) {
    const candidates = [];
    for (const oriented of [route, [...route].reverse()]) {
      for (let shift = 0; shift < oriented.length; shift++) {
        candidates.push([...oriented.slice(shift), ...oriented.slice(0, shift)].join(","));
      }
    }
    return candidates.sort()[0];
  }
  function closed(route, usedVertices) {
    for (const [next] of adjacent[route.at(-1)]) {
      if (next === route[0] && route.length >= 3) cycles.add(cycleKey(route));
      else if (!usedVertices.has(next)) closed([...route, next], new Set([...usedVertices, next]));
    }
  }
  for (let start = 0; start < n; start++) {
    walk([start], new Set());
    closed([start], new Set([start]));
  }
  let components = 0;
  const seen = new Set();
  for (let start = 0; start < n; start++) if (!seen.has(start)) {
    components++;
    const queue = [start]; seen.add(start);
    while (queue.length) {
      for (const [next] of adjacent[queue.shift()]) if (!seen.has(next)) {
        seen.add(next); queue.push(next);
      }
    }
  }
  return {
    trail_counts: trails.map(values => values.size),
    simple_cycle_count: cycles.size,
    component_count: components,
    connected: n > 0 && components === 1,
    cycle_rank: edges.length - n + components
  };
}

test("starter import preserves 60 cards, all 61 graphs, and returns a defensive copy", () => {
  const deck = engine.validateDeck(rawDeck);
  assert.notStrictEqual(deck, rawDeck);
  assert.equal(deck.cards.length, 60);
  assert.equal(deck.cards.reduce((total, c) => total + c.solutions.length, 0), 61);
  assert.equal(deck.rules.requires_cycle, true);
  deck.cards[0].trail_counts[1] = 999;
  assert.notEqual(rawDeck.cards[0].trail_counts[1], 999);
  assert.equal(engine.validateDeck(JSON.stringify(rawDeck)).cards.length, 60);
});

test("all 61 published solutions reproduce Python signatures and match their exact solution index", () => {
  const deck = engine.validateDeck(rawDeck);
  let checked = 0;
  for (const card of deck.cards) {
    card.solutions.forEach((solution, index) => {
      const analysis = engine.analyzeGraph(card.vertex_count, solution.edges);
      assert.deepEqual(analysis.trail_counts, card.trail_counts, card.id);
      assert.equal(analysis.simple_cycle_count, card.simple_cycle_count, card.id);
      assert.equal(analysis.cycle_rank, card.edge_count - card.vertex_count + 1);
      assert.equal(analysis.connected, true);
      assert.equal(analysis.component_count, 1);
      const checkedGraph = engine.checkGraph(card, card.vertex_count, solution.edges);
      assert.equal(checkedGraph.correct, true, card.id);
      assert.equal(checkedGraph.matchingSolutionIndex, index, card.id);
      assert.deepEqual(checkedGraph.differences, []);
      checked++;
    });
  }
  assert.equal(checked, 61);
});

test("all labeled graphs on four vertices agree with explicit route and cycle enumeration", () => {
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  for (let mask = 0; mask < 64; mask++) {
    const edges = pairs.filter((_, i) => mask & (1 << i));
    const actual = engine.analyzeGraph(4, edges);
    const expected = oracle(4, edges);
    for (const field of Object.keys(expected)) assert.deepEqual(actual[field], expected[field], `mask ${mask}, ${field}`);
  }
});

test("vertex revisits and multiplicities of closed prefixes remain valid open trails", () => {
  const lollipop = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]];
  assert.deepEqual(engine.analyzeGraph(5, lollipop).trail_counts, [5, 6, 4, 4, 2]);
  const twoTrianglesAtOneVertex = [[0, 1], [1, 2], [2, 0], [0, 3], [3, 4], [4, 0]];
  const actual = engine.analyzeGraph(5, twoTrianglesAtOneVertex);
  const expected = oracle(5, twoTrianglesAtOneVertex);
  assert.deepEqual(actual.trail_counts, expected.trail_counts);
  assert.equal(actual.simple_cycle_count, 2);
  assert.equal(actual.cycle_rank, 2);
});

test("empty and partial player graphs return useful exact results", () => {
  assert.deepEqual(engine.analyzeGraph(0, []), {
    vertex_count: 0, edge_count: 0, connected: false, component_count: 0,
    trail_counts: [], simple_cycle_count: 0, cycle_rank: 0
  });
  const isolated = engine.analyzeGraph(3, []);
  assert.equal(isolated.connected, false);
  assert.equal(isolated.component_count, 3);
  assert.equal(isolated.cycle_rank, 0);
  const singleEdge = engine.analyzeGraph(2, [[1, 0]]);
  assert.deepEqual(singleEdge.trail_counts, [1]);
  assert.equal(singleEdge.connected, true);
  const result = engine.checkGraph(rawDeck.cards[0], 0, []);
  assert.equal(result.correct, false);
  assert.equal(result.matchingSolutionIndex, -1);
  assert.ok(result.differences.some(d => d.field === "connected"));
});

test("exact isomorphism is invariant under relabeling and distinguishes regular nonisomorphic graphs", () => {
  for (const card of rawDeck.cards) for (const solution of card.solutions) {
    const relabeled = solution.edges.map(([a, b]) => [card.vertex_count - 1 - b, card.vertex_count - 1 - a]).reverse();
    assert.equal(engine.isIsomorphic(card.vertex_count, solution.edges, relabeled), true, solution.id);
  }
  // These two connected 3-regular graphs have identical initial/WL degree
  // colours; a complete adjacency-preserving search must distinguish them.
  const prism = [[0,1],[1,2],[2,0],[3,4],[4,5],[5,3],[0,3],[1,4],[2,5]];
  const k33 = [[0,3],[0,4],[0,5],[1,3],[1,4],[1,5],[2,3],[2,4],[2,5]];
  assert.equal(engine.isIsomorphic(6, prism, k33), false);
  const collision = rawDeck.cards.find(c => c.solutions.length === 2);
  assert.equal(engine.isIsomorphic(collision.vertex_count, collision.solutions[0].edges, collision.solutions[1].edges), false);
});

test("a modified target signature fails, while an unknown valid solution still succeeds", () => {
  const target = clone(rawDeck.cards[0]);
  target.trail_counts[1]++;
  const wrong = engine.checkGraph(target, target.vertex_count, target.solutions[0].edges);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.matchingSolutionIndex, -1);
  assert.ok(wrong.differences.some(d => d.field === "trail_counts" && d.length === 2 && d.expected === 4 && d.actual === 3));
  const collision = clone(rawDeck.cards.find(c => c.solutions.length === 2));
  const validEdges = collision.solutions[0].edges;
  collision.solutions = collision.solutions.slice(1);
  collision.solution_count = 1;
  const unknown = engine.checkGraph(collision, collision.vertex_count, validEdges);
  assert.equal(unknown.correct, true);
  assert.equal(unknown.matchingSolutionIndex, -1);
  assert.deepEqual(unknown.differences, []);
});

test("deck validation rejects acyclic, malformed, disconnected, and out-of-range data", () => {
  const mutations = [
    d => { delete d.rules.requires_cycle; },
    d => { d.rules.requires_cycle = false; },
    d => { d.cards[0].vertex_count = 2; },
    d => { d.cards[0].edge_count = 2; },
    d => { d.cards[0].simple_cycle_count = 0; },
    d => { d.cards[0].trail_counts.pop(); },
    d => { d.cards[0].trail_counts[1] = Number.MAX_SAFE_INTEGER + 1; },
    d => { d.cards[0].solutions[0].edges[0] = [0, 0]; },
    d => { d.cards[0].solutions[0].edges[0] = [0, 99]; },
    d => { d.cards[0].solutions[0].edges[0] = [...d.cards[0].solutions[0].edges[1]].reverse(); },
    d => { d.cards[0].solutions[0].positions[0] = [NaN, 0]; },
    d => { d.cards[0].solution_count = 17; },
    d => { d.cards[1].id = d.cards[0].id; },
    d => {
      const card = d.cards.find(c => c.vertex_count === 6 && c.edge_count === 6);
      card.solutions[0].edges = [[0,1],[1,2],[0,2],[3,4],[4,5],[3,5]];
    }
  ];
  for (const mutate of mutations) {
    const deck = clone(rawDeck); mutate(deck);
    assert.throws(() => engine.validateDeck(deck), error => error.code === "VALIDATION");
  }
  assert.throws(() => engine.validateDeck("{broken"), error => error.code === "VALIDATION");
  assert.throws(() => engine.analyzeGraph(3, [[0,0]]), error => error.code === "VALIDATION");
  assert.throws(() => engine.analyzeGraph(3, [[0,1],[1,0]]), error => error.code === "VALIDATION");
});

test("import rejects a relabeled isomorphic answer with a new ID, preserving attainable discovery counts", () => {
  const deck = clone(rawDeck);
  const card = deck.cards[29];
  assert.equal(card.solutions.length, 2);
  const duplicate = clone(card.solutions[0]);
  duplicate.id = "g_duplicate_with_different_labels";
  const swap = vertex => vertex === 0 ? 6 : vertex === 6 ? 0 : vertex;
  duplicate.edges = duplicate.edges.map(([a, b]) => [swap(a), swap(b)]);
  card.solutions[1] = duplicate;
  // These are different labeled edge sets, so an ordinary JSON/ID duplicate
  // check cannot catch the regression that made the 2/2 target unreachable.
  const edgeKey = edges => JSON.stringify(edges.map(e => [...e].sort((a,b) => a-b)).sort((a,b) => a[0]-b[0] || a[1]-b[1]));
  assert.notEqual(edgeKey(card.solutions[0].edges), edgeKey(card.solutions[1].edges));
  assert.equal(engine.checkGraph(card, card.vertex_count, card.solutions[1].edges).matchingSolutionIndex, 0);
  assert.throws(() => engine.validateDeck(deck), error => error.code === "VALIDATION" && /izomorficzne/.test(error.message));
  // Exhaustion must reject the entire import explicitly, not accept an
  // unchecked pair or report that the two graphs are nonisomorphic.
  assert.throws(() => engine.validateDeck(deck, { maxStates: 1 }), error => error.code === "BUDGET");
  assert.equal(engine.validateDeck(rawDeck).cards[29].solutions.length, 2);
});

test("budget exhaustion is explicit and never mistaken for a negative result", () => {
  const card = rawDeck.cards[0];
  for (const calculate of [
    () => engine.analyzeGraph(3, card.solutions[0].edges, { maxStates: 1 }),
    () => engine.checkGraph(card, 3, card.solutions[0].edges, { maxStates: 1 }),
    () => engine.isIsomorphic(3, card.solutions[0].edges, card.solutions[0].edges, { maxStates: 1 })
  ]) assert.throws(calculate, error => error.code === "BUDGET");
  const dense = [];
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) dense.push([a,b]);
  assert.throws(() => engine.analyzeGraph(12, dense, { maxStates: 2000 }), error => error.code === "BUDGET");
});

test("BigInt masks correctly handle vertex and edge indices above 31", () => {
  const n = 34, cycle = Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
  const actual = engine.analyzeGraph(n, cycle);
  assert.deepEqual(actual.trail_counts, [...Array(n - 1).fill(n), 0]);
  assert.equal(actual.simple_cycle_count, 1);
  assert.equal(actual.cycle_rank, 1);
  assert.equal(actual.connected, true);
});

test("the same source exports a worker-safe global without module, DOM, or imports", () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(enginePath, "utf8"), context);
  assert.equal(typeof context.GraphGameEngine.analyzeGraph, "function");
  const result = context.GraphGameEngine.analyzeGraph(3, [[0,1],[1,2],[2,0]]);
  assert.deepEqual(clone(result.trail_counts), [3,3,0]);
  assert.strictEqual(globalThis.GraphGameEngine, engine);
});
