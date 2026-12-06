/* Game of Trees — exact path-signature engine.
 * © Paweł Dłotko
 * A path never repeats a vertex. Its reversal is the same path.
 * No coordinates, labels, drawing angles or edge lengths enter the signature.
 */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GoTMath = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MAX_VERTICES = 12;
  const MAX_EDGES = MAX_VERTICES * (MAX_VERTICES - 1) / 2;
  const isId = value => (typeof value === "string" && value.length > 0) ||
    (typeof value === "number" && Number.isFinite(value));
  const validCount = value => Number.isSafeInteger(value) && value >= 0;

  /**
   * Analyze an editor state, including an empty or disconnected state.
   * nodes: [{id, x, y}, ...]; edges: [[id, id], ...].
   * Invalid entries are ignored for descriptive counts and recorded in errors;
   * an invalid state can never win. Id types are significant: 1 differs from "1".
   * components counts connected components, including isolated vertices.
   * degrees is sorted in descending order. Trailing signature zeros are omitted.
   * Above MAX_VERTICES, signature is [] and errors includes "too_many_nodes".
   */
  function analyze(nodes, edges) {
    const errors = [];
    const error = code => { if (!errors.includes(code)) errors.push(code); };
    const index = new Map();
    if (!Array.isArray(nodes)) {
      error("nodes_not_array");
      nodes = [];
    }
    for (const node of nodes) {
      if (!node || typeof node !== "object" || !isId(node.id)) {
        error("invalid_node");
      } else if (index.has(node.id)) {
        error("duplicate_node_id");
      } else {
        index.set(node.id, index.size);
      }
    }
    const n = index.size;
    if (n > MAX_VERTICES) error("too_many_nodes");
    const adjacency = Array.from({ length: n }, () => []);
    const uniqueEdges = new Set();
    if (!Array.isArray(edges)) {
      error("edges_not_array");
      edges = [];
    }
    for (const edge of edges) {
      if (!Array.isArray(edge) || edge.length !== 2) {
        error("invalid_edge");
        continue;
      }
      if (!index.has(edge[0]) || !index.has(edge[1])) {
        error("unknown_endpoint");
        continue;
      }
      const a = index.get(edge[0]);
      const b = index.get(edge[1]);
      if (a === b) {
        error("self_loop");
        continue;
      }
      const key = a < b ? a + ":" + b : b + ":" + a;
      if (uniqueEdges.has(key)) {
        error("duplicate_edge");
        continue;
      }
      uniqueEdges.add(key);
      adjacency[a].push(b);
      adjacency[b].push(a);
    }
    const m = uniqueEdges.size;
    let components = 0;
    const visited = new Set();
    for (let start = 0; start < n; start += 1) {
      if (visited.has(start)) continue;
      components += 1;
      const stack = [start];
      visited.add(start);
      while (stack.length) {
        for (const next of adjacency[stack.pop()]) {
          if (!visited.has(next)) {
            visited.add(next);
            stack.push(next);
          }
        }
      }
    }
    const isConnected = n > 0 && components === 1;
    const cycleRank = m - n + components;
    const hasCycle = cycleRank > 0;
    const isTree = isConnected && !hasCycle;
    const degrees = adjacency.map(neighbors => neighbors.length).sort((a, b) => b - a);
    let triangles = 0;
    for (let a = 0; a < n; a += 1) {
      for (const b of adjacency[a]) {
        if (b <= a) continue;
        for (const c of adjacency[b]) {
          if (c > b && adjacency[a].includes(c)) triangles += 1;
        }
      }
    }

    // dp[S,v] counts oriented simple paths using exactly S and ending at v.
    // Each extension adds a previously unused vertex; cycles cannot repeat it.
    // Every positive-length undirected path occurs in its two orientations.
    let signature = [];
    if (n <= MAX_VERTICES) {
      if (n === 0) {
        signature = [0];
      } else {
        const subsetCount = 1 << n;
        const dp = new Float64Array(subsetCount * n);
        const sizes = new Uint8Array(subsetCount);
        const oriented = new Float64Array(n);
        for (let v = 0; v < n; v += 1) dp[(1 << v) * n + v] = 1;
        for (let mask = 1; mask < subsetCount; mask += 1) {
          sizes[mask] = sizes[mask >> 1] + (mask & 1);
          const length = sizes[mask] - 1;
          for (let v = 0; v < n; v += 1) {
            const count = dp[mask * n + v];
            if (!count) continue;
            oriented[length] += count;
            for (const next of adjacency[v]) {
              const bit = 1 << next;
              if (!(mask & bit)) dp[(mask | bit) * n + next] += count;
            }
          }
        }
        signature = Array.from(oriented, (count, k) => k === 0 ? count : count / 2);
        while (signature.length > 1 && signature[signature.length - 1] === 0) {
          signature.pop();
        }
      }
    }
    return { n, m, components, isConnected, hasCycle, isTree, signature, degrees, triangles, cycleRank, errors };
  }

  /** Compare whole signatures, allowing omitted trailing zero coefficients. */
  function sameSignature(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || !a.every(validCount) || !b.every(validCount)) {
      return false;
    }
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i += 1) {
      if ((a[i] || 0) !== (b[i] || 0)) return false;
    }
    return true;
  }

  /** A reference drawing is not a restriction: every matching graph wins. */
  function matches(analysis, target, mode) {
    if (!analysis || !target || (mode !== "trees" && mode !== "graphs")) return false;
    if (!Array.isArray(analysis.errors) || analysis.errors.length || !analysis.isConnected) return false;
    if (mode === "trees" && !analysis.isTree) return false;
    if (!validCount(target.n) || !validCount(target.m)) return false;
    return analysis.n === target.n && analysis.m === target.m &&
      sameSignature(analysis.signature, target.signature);
  }

  /**
   * Exact isomorphism test for simple, undirected, 0-based graphs.
   * Vertex labels and edge order/orientation do not matter. At most 12 vertices
   * and 66 edges are accepted. Invalid input returns false, never a partial match.
   */
  function isomorphic(n, edgesA, edgesB) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_VERTICES) return false;
    const matrix = edges => {
      if (!Array.isArray(edges) || edges.length > MAX_EDGES) return null;
      const a = Array.from({ length: n }, () => new Uint8Array(n));
      for (const edge of edges) {
        if (!Array.isArray(edge) || edge.length !== 2) return null;
        const [u, v] = edge;
        if (!Number.isInteger(u) || !Number.isInteger(v) || u < 0 || v < 0 || u >= n || v >= n || u === v || a[u][v]) return null;
        a[u][v] = 1;
        a[v][u] = 1;
      }
      return a;
    };
    const a = matrix(edgesA);
    const b = matrix(edgesB);
    if (!a || !b || edgesA.length !== edgesB.length) return false;
    const degA = a.map(row => row.reduce((sum, bit) => sum + bit, 0));
    const degB = b.map(row => row.reduce((sum, bit) => sum + bit, 0));
    const fingerprint = (matrix, degrees, v) => degrees[v] + ":" +
      Array.from(matrix[v]).flatMap((adjacent, u) => adjacent ? [degrees[u]] : []).sort((x, y) => x - y).join(",");
    const printsA = a.map((_, v) => fingerprint(a, degA, v));
    const printsB = b.map((_, v) => fingerprint(b, degB, v));
    if (printsA.slice().sort().join(";") !== printsB.slice().sort().join(";")) return false;
    const candidates = printsA.map(value => printsB.flatMap((other, v) => value === other ? [v] : []));
    const order = Array.from({ length: n }, (_, i) => i)
      .sort((u, v) => candidates[u].length - candidates[v].length || degA[v] - degA[u]);
    const mapping = Array(n).fill(-1);
    const used = new Set();
    const assign = depth => {
      if (depth === n) return true;
      const u = order[depth];
      for (const v of candidates[u]) {
        if (used.has(v)) continue;
        let consistent = true;
        for (let k = 0; k < depth; k += 1) {
          const previous = order[k];
          if (a[u][previous] !== b[v][mapping[previous]]) { consistent = false; break; }
        }
        if (!consistent) continue;
        mapping[u] = v;
        used.add(v);
        if (assign(depth + 1)) return true;
        used.delete(v);
        mapping[u] = -1;
      }
      return false;
    };
    return assign(0);
  }

  /** Return one BFS spanning tree of a valid connected 0-based graph; else []. */
  function spanningTree(n, edges) {
    if (!Number.isInteger(n) || n < 1 || n > MAX_VERTICES) return [];
    const analysis = analyze(Array.from({ length: n }, (_, id) => ({ id })), edges);
    if (analysis.errors.length || !analysis.isConnected) return [];
    const adjacency = Array.from({ length: n }, () => []);
    for (const [a, b] of edges) {
      adjacency[a].push(b);
      adjacency[b].push(a);
    }
    const seen = new Set([0]);
    const queue = [0];
    const tree = [];
    for (let i = 0; i < queue.length; i += 1) {
      const a = queue[i];
      for (const b of adjacency[a]) {
        if (seen.has(b)) continue;
        seen.add(b);
        queue.push(b);
        tree.push([a, b]);
      }
    }
    return tree;
  }

  return Object.freeze({ MAX_VERTICES, MAX_EDGES, analyze, sameSignature, matches, isomorphic, spanningTree });
});
