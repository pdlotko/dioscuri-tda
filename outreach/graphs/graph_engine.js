/* Game of Graphs: exact, DOM-free graph calculations and deck validation.
 * Usable in a browser, a Web Worker, and Node.js. No network or dependencies.
 * A work-limit failure throws error.code === 'BUDGET'; it never means false.
 */
(function (root, factory) {
  "use strict";
  const engine = factory();
  if (typeof module === "object" && module.exports) module.exports = engine;
  root.GraphGameEngine = engine;
})(typeof globalThis !== "undefined" ? globalThis : self, function () {
  "use strict";

  const LIMITS = Object.freeze({
    maxVertices: 64,
    maxEdges: 256,
    maxCards: 5000,
    maxSolutionsPerCard: 2000,
    maxTotalSolutions: 10000,
    maxJsonCharacters: 20_000_000,
    defaultMaxStates: 250_000,
    maxActiveTrailStates: 120_000
  });
  const GROUP_BY = Object.freeze([
    "vertex_count", "edge_count", "trail_counts", "simple_cycle_count"
  ]);
  const RULES = Object.freeze({
    graph_type: "connected_simple_undirected",
    requires_cycle: true,
    trail_type: "open_edge_simple",
    distinct_endpoints: true,
    reverse_equivalent: true,
    cycle_type: "simple_undirected",
    group_by: GROUP_BY
  });

  function failure(code, message) {
    const error = new Error(message);
    error.name = code === "BUDGET" ? "GraphBudgetError" : "GraphValidationError";
    error.code = code;
    return error;
  }
  function requireCondition(condition, message) {
    if (!condition) throw failure("VALIDATION", message);
  }
  function integer(value, name, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
    requireCondition(Number.isSafeInteger(value) && value >= minimum && value <= maximum,
      `${name}: wymagana liczba całkowita od ${minimum} do ${maximum}.`);
    return value;
  }
  function object(value, name) {
    requireCondition(value !== null && typeof value === "object" && !Array.isArray(value),
      `${name}: wymagany obiekt.`);
    return value;
  }
  function identifier(value, name) {
    requireCondition(typeof value === "string" && value.trim().length > 0 && value.length <= 256,
      `${name}: wymagany niepusty identyfikator o długości do 256 znaków.`);
    return value;
  }
  function budget(options = {}) {
    object(options, "Opcje obliczeń");
    const maximum = options.maxStates === undefined ? LIMITS.defaultMaxStates :
      integer(options.maxStates, "maxStates", 1);
    let used = 0;
    return {
      tick(amount = 1) {
        used += amount;
        if (used > maximum) {
          throw failure("BUDGET",
            `Przekroczono limit obliczeń (${maximum} stanów). Wynik nie został ustalony; zwiększ limit lub wybierz mniejszy graf.`);
        }
      }
    };
  }
  function exactAdd(a, b) {
    if (b > Number.MAX_SAFE_INTEGER - a) {
      throw failure("BUDGET", "Liczba tras przekracza zakres dokładnych liczb całkowitych JavaScript. Wynik nie został ustalony.");
    }
    return a + b;
  }

  function normalizeGraph(n, edges) {
    integer(n, "Liczba wierzchołków", 0, LIMITS.maxVertices);
    requireCondition(Array.isArray(edges), "Krawędzie muszą być listą par indeksów.");
    requireCondition(edges.length <= LIMITS.maxEdges,
      `Obsługiwane są grafy mające najwyżej ${LIMITS.maxEdges} krawędzi.`);
    const normalized = [];
    const seen = new Set();
    for (const edge of edges) {
      requireCondition(Array.isArray(edge) && edge.length === 2, "Każda krawędź musi zawierać dwa końce.");
      let [a, b] = edge;
      integer(a, "Indeks wierzchołka", 0, n - 1);
      integer(b, "Indeks wierzchołka", 0, n - 1);
      requireCondition(a !== b, "Pętle od wierzchołka do niego samego są niedozwolone.");
      if (a > b) [a, b] = [b, a];
      const key = `${a},${b}`;
      requireCondition(!seen.has(key), "Powtórzone lub równoległe krawędzie są niedozwolone.");
      seen.add(key);
      normalized.push([a, b]);
    }
    normalized.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return normalized;
  }

  function graphData(n, edges) {
    const neighbours = Array.from({ length: n }, () => []);
    const adjacent = Array.from({ length: n }, () => []);
    const masks = Array(n).fill(0n);
    edges.forEach(([a, b], i) => {
      const edgeBit = 1n << BigInt(i);
      neighbours[a].push(b); neighbours[b].push(a);
      adjacent[a].push([b, edgeBit]); adjacent[b].push([a, edgeBit]);
      masks[a] |= 1n << BigInt(b); masks[b] |= 1n << BigInt(a);
    });
    let components = 0;
    const seen = Array(n).fill(false);
    for (let start = 0; start < n; start++) {
      if (seen[start]) continue;
      components++;
      const pending = [start]; seen[start] = true;
      while (pending.length) {
        const u = pending.pop();
        for (const v of neighbours[u]) if (!seen[v]) {
          seen[v] = true; pending.push(v);
        }
      }
    }
    return { neighbours, adjacent, masks, components, connected: n > 0 && components === 1 };
  }

  function countTrails(n, edges, data, work) {
    const m = edges.length;
    const directed = Array(m).fill(0);
    // BigInt masks avoid the 32-bit truncation of JavaScript bitwise Numbers.
    const shift = BigInt(Math.max(1, Math.ceil(Math.log2(Math.max(n, 1)))));
    const endpointMask = (1n << shift) - 1n;
    for (let start = 0; start < n; start++) {
      work.tick();
      let layer = new Map([[BigInt(start), 1]]);
      for (let length = 0; length <= m && layer.size; length++) {
        const following = new Map();
        for (const [encoded, multiplicity] of layer) {
          const endpoint = Number(encoded & endpointMask);
          const used = encoded >> shift;
          if (length && endpoint !== start) {
            directed[length - 1] = exactAdd(directed[length - 1], multiplicity);
          }
          // Closed intermediate prefixes still extend to valid open trails.
          for (const [next, edgeBit] of data.adjacent[endpoint]) {
            if (used & edgeBit) continue;
            const state = ((used | edgeBit) << shift) | BigInt(next);
            const previous = following.get(state);
            if (previous === undefined) {
              work.tick(); // Check BEFORE allocating the new state.
              if (following.size >= LIMITS.maxActiveTrailStates) {
                throw failure("BUDGET", "Przekroczono limit pamięci obliczeń szlaków. Wynik nie został ustalony.");
              }
              following.set(state, multiplicity);
            } else {
              following.set(state, exactAdd(previous, multiplicity));
            }
          }
        }
        layer = following;
      }
    }
    return directed.map(value => {
      if (value % 2 !== 0) throw new Error("Niespójny wynik: otwarty szlak powinien mieć odwrócenie.");
      return value / 2;
    });
  }

  function countCycles(n, data, work) {
    let count = 0;
    function walk(start, path, used) {
      work.tick();
      const endpoint = path[path.length - 1];
      for (const next of data.neighbours[endpoint]) {
        if (next === start) {
          if (path.length >= 3 && path[1] < endpoint) count = exactAdd(count, 1);
        } else if (next > start && !(used & (1n << BigInt(next)))) {
          path.push(next);
          walk(start, path, used | (1n << BigInt(next)));
          path.pop();
        }
      }
    }
    // The start is the cycle's least vertex; the second<last condition picks
    // one orientation, so rotations and reversal contribute only once.
    for (let start = 0; start < n; start++) walk(start, [start], 1n << BigInt(start));
    return count;
  }

  function analyzeNormalized(n, edges, work) {
    const data = graphData(n, edges);
    return {
      vertex_count: n,
      edge_count: edges.length,
      connected: data.connected,
      component_count: data.components,
      trail_counts: countTrails(n, edges, data, work),
      simple_cycle_count: countCycles(n, data, work),
      cycle_rank: edges.length - n + data.components
    };
  }

  function analyzeGraph(n, edges, options = {}) {
    return analyzeNormalized(n, normalizeGraph(n, edges), budget(options));
  }

  function colorHistogram(colors) {
    const histogram = new Map();
    for (const color of colors) histogram.set(color, (histogram.get(color) || 0) + 1);
    return [...histogram].sort((a, b) => a[0] - b[0]);
  }
  function equalHistogram(a, b) {
    const ha = colorHistogram(a), hb = colorHistogram(b);
    return ha.length === hb.length && ha.every((entry, i) => entry[0] === hb[i][0] && entry[1] === hb[i][1]);
  }

  function jointColors(n, a, b, work) {
    let ca = a.neighbours.map(ns => ns.length), cb = b.neighbours.map(ns => ns.length);
    if (!equalHistogram(ca, cb)) return null;
    for (let iteration = 0; iteration < n; iteration++) {
      const oldClassCount = new Set(ca).size;
      const makeSignatures = (data, colors) => data.neighbours.map((neighbours, vertex) => {
        work.tick();
        const histogram = new Map();
        for (const other of neighbours) {
          const color = colors[other]; histogram.set(color, (histogram.get(color) || 0) + 1);
        }
        return JSON.stringify([colors[vertex], [...histogram].sort((x, y) => x[0] - y[0])]);
      });
      const sa = makeSignatures(a, ca), sb = makeSignatures(b, cb);
      const labels = new Map([...new Set([...sa, ...sb])].sort().map((signature, i) => [signature, i]));
      ca = sa.map(s => labels.get(s)); cb = sb.map(s => labels.get(s));
      if (!equalHistogram(ca, cb)) return null;
      if (new Set(ca).size === oldClassCount) return [ca, cb];
    }
    return [ca, cb];
  }

  function isomorphicNormalized(n, edgesA, edgesB, work) {
    if (edgesA.length !== edgesB.length) return false;
    if (!n) return true;
    const a = graphData(n, edgesA), b = graphData(n, edgesB);
    if (a.components !== b.components) return false;
    const colors = jointColors(n, a, b, work);
    if (colors === null) return false;
    const [ca, cb] = colors;
    const mapping = Array(n).fill(-1), usedB = Array(n).fill(false);
    const mappedA = [];
    function compatible(u, v) {
      work.tick();
      for (const other of mappedA) {
        // Charge consistency work as well as recursive search nodes. This
        // prevents large imported graphs from hiding excessive work inside
        // a single backtracking state.
        work.tick();
        const adjacentA = !!(a.masks[u] & (1n << BigInt(other)));
        const adjacentB = !!(b.masks[v] & (1n << BigInt(mapping[other])));
        if (adjacentA !== adjacentB) return false;
      }
      return true;
    }
    function search() {
      work.tick();
      if (mappedA.length === n) return true;
      let chosen = -1, candidates = null;
      for (let u = 0; u < n; u++) {
        if (mapping[u] !== -1) continue;
        const available = [];
        for (let v = 0; v < n; v++) {
          if (!usedB[v] && ca[u] === cb[v] && compatible(u, v)) available.push(v);
        }
        if (!available.length) return false;
        if (candidates === null || available.length < candidates.length) {
          chosen = u; candidates = available;
        }
      }
      const representatives = [];
      for (const v of candidates) {
        // Only exact twins may be skipped. Their transposition is a known
        // automorphism and fixes all already-mapped vertices.
        if (representatives.some(w =>
          (b.masks[v] & ~(1n << BigInt(w))) === (b.masks[w] & ~(1n << BigInt(v))))) continue;
        representatives.push(v);
        mapping[chosen] = v; usedB[v] = true; mappedA.push(chosen);
        if (search()) return true;
        mappedA.pop(); usedB[v] = false; mapping[chosen] = -1;
      }
      return false;
    }
    return search();
  }

  function isIsomorphic(n, edgesA, edgesB, options = {}) {
    return isomorphicNormalized(n, normalizeGraph(n, edgesA), normalizeGraph(n, edgesB), budget(options));
  }

  function validateTarget(card) {
    object(card, "Karta");
    const n = integer(card.vertex_count, "vertex_count", 3, LIMITS.maxVertices);
    const maximum = Math.min(LIMITS.maxEdges, n * (n - 1) / 2);
    const m = integer(card.edge_count, "edge_count", n, maximum);
    integer(card.simple_cycle_count, "simple_cycle_count", 1);
    requireCondition(Array.isArray(card.trail_counts) && card.trail_counts.length === m,
      "trail_counts musi zawierać dokładnie m wartości, dla długości od 1 do m.");
    card.trail_counts.forEach(value => integer(value, "Liczba szlaków", 0));
    requireCondition(card.trail_counts[0] === m, "Liczba szlaków długości 1 musi być równa liczbie krawędzi.");
    if (card.cycle_rank !== undefined) {
      requireCondition(card.cycle_rank === m - n + 1, "Niepoprawna wartość cycle_rank.");
    }
    return { n, m };
  }

  function checkGraph(card, n, edges, options = {}) {
    const target = validateTarget(card);
    const normalized = normalizeGraph(n, edges);
    const work = budget(options);
    const analysis = analyzeNormalized(n, normalized, work);
    const differences = [];
    for (const [field, expected] of [
      ["vertex_count", target.n], ["edge_count", target.m],
      ["connected", true], ["simple_cycle_count", card.simple_cycle_count]
    ]) {
      if (analysis[field] !== expected) differences.push({ field, expected, actual: analysis[field] });
    }
    for (let index = 0; index < Math.max(target.m, normalized.length); index++) {
      const expected = card.trail_counts[index] || 0;
      const actual = analysis.trail_counts[index] || 0;
      if (actual !== expected) differences.push({ field: "trail_counts", length: index + 1, expected, actual });
    }
    const correct = differences.length === 0;
    let matchingSolutionIndex = -1;
    if (correct && Array.isArray(card.solutions)) {
      for (let i = 0; i < card.solutions.length; i++) {
        const candidate = normalizeGraph(n, card.solutions[i].edges);
        if (isomorphicNormalized(n, normalized, candidate, work)) {
          matchingSolutionIndex = i;
          break;
        }
      }
    }
    return { correct, analysis, matchingSolutionIndex, differences };
  }

  function validateDeck(raw, options = {}) {
    // This verifies the schema and every supplied graph's structural validity.
    // Isomorphic duplicates are rejected with exact, budgeted comparisons.
    // It does NOT prove exhaustive solution lists or recompute expensive trail
    // signatures. The Python generator's --deep --complete does that; gameplay
    // checkGraph independently computes the actual constructed graph's counts.
    const importWork = budget(options);
    let deck;
    try {
      const serialized = typeof raw === "string" ? raw : JSON.stringify(raw);
      requireCondition(typeof serialized === "string" && serialized.length <= LIMITS.maxJsonCharacters,
        "Plik JSON jest pusty albo przekracza dozwolony rozmiar.");
      deck = JSON.parse(serialized);
    } catch (error) {
      if (error && error.code === "VALIDATION") throw error;
      throw failure("VALIDATION", "Nie można odczytać poprawnego JSON: " + error.message);
    }
    object(deck, "Talia");
    requireCondition(deck.format === "game-of-graphs" && deck.schema_version === 1,
      "Wymagany format game-of-graphs, schema_version 1.");
    object(deck.rules, "rules");
    requireCondition(Object.keys(deck.rules).length === Object.keys(RULES).length,
      "Nieobsługiwana lista reguł gry.");
    for (const key of Object.keys(RULES)) {
      const expected = RULES[key];
      if (Array.isArray(expected)) {
        requireCondition(Array.isArray(deck.rules[key]) && deck.rules[key].length === expected.length &&
          deck.rules[key].every((value, i) => value === expected[i]), `Niepoprawna reguła ${key}.`);
      } else requireCondition(deck.rules[key] === expected, `Niepoprawna reguła ${key}.`);
    }
    requireCondition(Array.isArray(deck.cards) && deck.cards.length >= 1 && deck.cards.length <= LIMITS.maxCards,
      `Talia musi zawierać od 1 do ${LIMITS.maxCards} kart.`);
    requireCondition(Array.isArray(deck.enumerations) && deck.enumerations.length > 0,
      "Brakuje metadanych pełnych enumeracji źródłowych.");
    const enumerations = new Map();
    for (const entry of deck.enumerations) {
      object(entry, "Enumeracja");
      const n = integer(entry.vertex_count, "vertex_count enumeracji", 3, LIMITS.maxVertices);
      const m = integer(entry.edge_count, "edge_count enumeracji", n, Math.min(LIMITS.maxEdges, n * (n - 1) / 2));
      requireCondition(entry.complete === true, "Enumeracja musi mieć complete=true.");
      const classes = integer(entry.nonisomorphic_graph_count, "Liczba klas grafów", 1);
      integer(entry.signature_group_count, "Liczba grup sygnatur", 1, classes);
      identifier(entry.method, "Metoda enumeracji");
      const key = `${n},${m}`;
      requireCondition(!enumerations.has(key), "Powtórzona para parametrów w enumerations.");
      enumerations.set(key, entry);
    }
    const cardIds = new Set(), signatures = new Set(), graphIds = new Set();
    const included = new Map();
    let solutionTotal = 0;
    for (const card of deck.cards) {
      const { n, m } = validateTarget(card);
      identifier(card.id, "Identyfikator karty");
      requireCondition(!cardIds.has(card.id), "Powtórzony identyfikator karty.");
      cardIds.add(card.id);
      const signature = JSON.stringify([n, m, card.trail_counts, card.simple_cycle_count]);
      requireCondition(!signatures.has(signature), "Powtórzona sygnatura: scal jej rozwiązania w jedną kartę.");
      signatures.add(signature);
      requireCondition(card.complete === true, "Lista rozwiązań karty musi deklarować complete=true.");
      const pair = `${n},${m}`;
      requireCondition(enumerations.has(pair), "Brakuje enumeracji źródłowej dla parametrów karty.");
      requireCondition(Array.isArray(card.solutions) && card.solutions.length >= 1 && card.solutions.length <= LIMITS.maxSolutionsPerCard,
        `Karta wymaga od 1 do ${LIMITS.maxSolutionsPerCard} rozwiązań.`);
      if (card.solution_count !== undefined) {
        requireCondition(card.solution_count === card.solutions.length, "solution_count nie zgadza się z listą rozwiązań.");
      }
      const edgesSeen = new Set();
      const isomorphismBuckets = new Map();
      for (const solution of card.solutions) {
        object(solution, "Rozwiązanie");
        identifier(solution.id, "Identyfikator grafu");
        requireCondition(!graphIds.has(solution.id), "Powtórzony identyfikator rozwiązania.");
        graphIds.add(solution.id);
        solution.edges = normalizeGraph(n, solution.edges);
        requireCondition(solution.edges.length === m, "Rozwiązanie ma niepoprawną liczbę krawędzi.");
        const data = graphData(n, solution.edges);
        requireCondition(data.connected, "Rozwiązanie musi być grafem spójnym.");
        // Connected and m>=n proves the existence of a cycle in a simple graph.
        const key = JSON.stringify(solution.edges);
        requireCondition(!edgesSeen.has(key), "Powtórzone rozwiązanie w karcie.");
        edgesSeen.add(key);
        // Distinct edge arrays or IDs may still be relabelings of the same
        // graph. Such duplicates would make a card's discovery counter
        // impossible to complete: checkGraph always returns the first match.
        // Degrees reject obvious nonmatches; the exact comparison below also
        // refines colours before searching. All cards share one import budget.
        const degrees = data.neighbours.map(ns => ns.length).sort((a, b) => a - b).join(",");
        const previousGraphs = isomorphismBuckets.get(degrees) || [];
        for (const previous of previousGraphs) {
          importWork.tick();
          requireCondition(!isomorphicNormalized(n, previous, solution.edges, importWork),
            "Dwa rozwiązania tej samej karty są izomorficzne. Zostaw tylko jeden rysunek każdego typu grafu.");
        }
        previousGraphs.push(solution.edges);
        isomorphismBuckets.set(degrees, previousGraphs);
        if (solution.positions !== undefined) {
          requireCondition(Array.isArray(solution.positions) && solution.positions.length === n,
            "positions musi zawierać jedną parę współrzędnych na każdy wierzchołek.");
          for (const point of solution.positions) {
            requireCondition(Array.isArray(point) && point.length === 2 && point.every(value =>
              typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1),
              "Współrzędne muszą należeć do przedziału [0,1].");
          }
        }
      }
      solutionTotal += card.solutions.length;
      requireCondition(solutionTotal <= LIMITS.maxTotalSolutions,
        `Talia przekracza limit ${LIMITS.maxTotalSolutions} rozwiązań.`);
      const counts = included.get(pair) || { cards: 0, graphs: 0 };
      counts.cards++; counts.graphs += card.solutions.length;
      included.set(pair, counts);
    }
    for (const [pair, counts] of included) {
      const source = enumerations.get(pair);
      requireCondition(counts.cards <= source.signature_group_count && counts.graphs <= source.nonisomorphic_graph_count,
        "Liczby kart lub rozwiązań przekraczają deklarowaną enumerację źródłową.");
    }
    return deck;
  }

  return Object.freeze({
    version: "1.0.1",
    RULES,
    LIMITS,
    validateDeck,
    analyzeGraph,
    isIsomorphic,
    checkGraph
  });
});
