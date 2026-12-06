/*
 * MST browser generator, version 1. No network or third-party dependencies.
 * Browser: load mst-core.js first; then use window.MSTGenerator.
 * Node: const G = require('./mst-generator-core.js');
 *
 * API:
 *   edgeBounds({family, vertices}) -> {min, max, cyclePossible}
 *   generateCatalogue(options) -> a version-1 catalogue
 *   mergeCatalogues(existing, additional) -> a validated merged catalogue
 *   validateCatalogue(raw) -> the same validation used by the game
 *
 * Options: count 1..100, vertices 4..20, edges (exact), family
 * outerplanar/grid/bridge, weightMin/weightMax 1..999, level 0..3,
 * mode any/unique/multiple, seed (text, <=64 characters), language pl/en.
 *
 * Each family supplies a connected planar host graph. A random spanning tree
 * plus a subset of its remaining edges gives the requested exact edge count.
 * For unique MSTs, every non-tree edge is heavier than its tree-path maximum.
 * For multiple MSTs, at least one such edge equals its tree-path maximum.
 * These constructions use the cycle property; no spanning-tree enumeration.
 * Sampling is reproducible, but is not uniform over planar graphs.
 */
(function (root, factory) {
  'use strict';
  let mathematics = root.MSTMath;
  if (!mathematics && typeof module === 'object' && module.exports) {
    require('./mst-core.js');
    mathematics = globalThis.MSTMath;
  }
  const api = factory(mathematics);
  root.MSTGenerator = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis, function (M) {
  'use strict';
  if (!M) throw new Error('Load mst-core.js before mst-generator-core.js.');

  class GeneratorError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.name = 'GeneratorError';
      this.code = code;
      this.details = details;
    }
  }

  const families = ['outerplanar', 'grid', 'bridge'];
  const modes = ['any', 'unique', 'multiple'];
  const names = {
    outerplanar: {pl: 'Pierścień z cięciwami', en: 'Ring with chords'},
    grid: {pl: 'Siatka', en: 'Grid'},
    bridge: {pl: 'Dwie części i most', en: 'Two parts and a bridge'}
  };

  function integer(value, minimum, maximum, field) {
    if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
      throw new GeneratorError('range', {field, minimum, maximum});
    }
    return value;
  }

  function edgeBounds(options) {
    const n = integer(options.vertices, 4, 20, 'vertices');
    if (!families.includes(options.family)) throw new GeneratorError('family');
    let maximum;
    if (options.family === 'outerplanar') maximum = 2 * n - 3;
    else if (options.family === 'bridge') maximum = 2 * n - 5;
    else {
      const columns = Math.round(Math.sqrt(n));
      const rows = Math.ceil(n / columns);
      maximum = 2 * n - columns - rows;
    }
    return {min: n - 1, max: maximum, cyclePossible: maximum >= n};
  }

  function normalizeOptions(raw = {}) {
    const options = {
      count: raw.count === undefined ? 12 : raw.count,
      vertices: raw.vertices === undefined ? 8 : raw.vertices,
      edges: raw.edges === undefined ? 10 : raw.edges,
      family: raw.family === undefined ? 'outerplanar' : raw.family,
      weightMin: raw.weightMin === undefined ? 1 : raw.weightMin,
      weightMax: raw.weightMax === undefined ? 20 : raw.weightMax,
      level: raw.level === undefined ? 1 : raw.level,
      mode: raw.mode === undefined ? 'any' : raw.mode,
      seed: raw.seed === undefined ? '20261206' : String(raw.seed),
      language: raw.language === undefined ? 'pl' : raw.language,
      automaticSum: raw.automaticSum === undefined ? false : raw.automaticSum
    };
    integer(options.count, 1, 100, 'count');
    integer(options.vertices, 4, 20, 'vertices');
    integer(options.weightMin, 1, 999, 'weightMin');
    integer(options.weightMax, 1, 999, 'weightMax');
    integer(options.level, 0, 3, 'level');
    if (options.weightMin > options.weightMax) throw new GeneratorError('weightOrder');
    if (!modes.includes(options.mode)) throw new GeneratorError('mode');
    if (!options.seed.trim() || options.seed.length > 64) throw new GeneratorError('seed');
    if (!['pl', 'en'].includes(options.language)) throw new GeneratorError('language');
    if (typeof options.automaticSum !== 'boolean') throw new GeneratorError('automaticSum');
    const bounds = edgeBounds(options);
    integer(options.edges, bounds.min, bounds.max, 'edges');
    if (options.mode === 'multiple' && options.edges < options.vertices) {
      throw new GeneratorError('needsCycle');
    }
    if (options.mode === 'unique' && options.edges >= options.vertices &&
        options.weightMin === options.weightMax) {
      throw new GeneratorError('uniqueWeights');
    }
    return options;
  }

  // FNV-1a hashes a Unicode seed to a deterministic 32-bit PRNG seed.
  function hash(text) {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++) {
      value ^= text.charCodeAt(i);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }

  function randomSource(seed) {
    let state = hash(seed);
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(array, random) {
    const result = array.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function randomInteger(random, minimum, maximum) {
    return minimum + Math.floor(random() * (maximum - minimum + 1));
  }

  function node(id, x, y) {
    return {id: String.fromCharCode(65 + id), x: Math.round(x * 1000) / 1000,
      y: Math.round(y * 1000) / 1000};
  }

  function polygonEdges(offset, size, anchor) {
    const edges = [], keys = new Set();
    function add(a, b) {
      const u = offset + a, v = offset + b;
      const pair = u < v ? [u, v] : [v, u];
      const key = pair.join(':');
      if (u !== v && !keys.has(key)) { keys.add(key); edges.push(pair); }
    }
    for (let i = 0; i < size; i++) add(i, (i + 1) % size);
    for (let i = 2; i < size - 1; i++) add(anchor, (anchor + i) % size);
    return edges;
  }

  function hostGraph(options, random) {
    const n = options.vertices, nodes = [], edges = [];
    if (options.family === 'outerplanar') {
      const phase = random() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const angle = phase + 2 * Math.PI * i / n;
        nodes.push(node(i, 400 + 340 * Math.cos(angle), 275 + 220 * Math.sin(angle)));
      }
      edges.push(...polygonEdges(0, n, Math.floor(random() * n)));
    } else if (options.family === 'grid') {
      const columns = Math.round(Math.sqrt(n)), rows = Math.ceil(n / columns);
      for (let i = 0; i < n; i++) {
        const column = i % columns, row = Math.floor(i / columns);
        nodes.push(node(i, 100 + 600 * column / (columns - 1), 90 + 370 * row / (rows - 1)));
        if (column > 0) edges.push([i - 1, i]);
        if (row > 0) edges.push([i - columns, i]);
      }
    } else {
      const left = Math.floor(n / 2), right = n - left;
      for (let i = 0; i < left; i++) {
        const angle = 2 * Math.PI * i / left;
        nodes.push(node(i, 200 + 130 * Math.cos(angle), 275 + 180 * Math.sin(angle)));
      }
      for (let i = 0; i < right; i++) {
        const angle = Math.PI + 2 * Math.PI * i / right;
        nodes.push(node(left + i, 600 + 130 * Math.cos(angle), 275 + 180 * Math.sin(angle)));
      }
      edges.push(...polygonEdges(0, left, Math.floor(random() * left)),
        ...polygonEdges(left, right, Math.floor(random() * right)), [0, left]);
    }
    return {nodes, edges};
  }

  function spanningIndices(nodes, edges, random) {
    const disjoint = new M.DSU(nodes.map(n => n.id)), result = [];
    for (const index of shuffle(edges.map((_, i) => i), random)) {
      const edge = edges[index];
      if (disjoint.union(edge.u, edge.v)) result.push(index);
    }
    if (disjoint.count !== 1) throw new GeneratorError('internalDisconnected');
    return result;
  }

  function chooseEdges(host, count, random) {
    const candidates = host.edges.map(([a, b]) => ({u: host.nodes[a].id, v: host.nodes[b].id, w: 1}));
    const tree = spanningIndices(host.nodes, candidates, random);
    const chosen = new Set(tree);
    for (const index of shuffle(candidates.map((_, i) => i).filter(i => !chosen.has(i)), random)) {
      if (chosen.size === count) break;
      chosen.add(index);
    }
    return shuffle(Array.from(chosen), random).map(index => ({...candidates[index]}));
  }

  function assignWeights(graph, options, random) {
    const low = options.weightMin, high = options.weightMax;
    if (options.mode === 'any') {
      graph.edges.forEach(edge => { edge.w = randomInteger(random, low, high); });
      return;
    }
    const tree = spanningIndices(graph.nodes, graph.edges, random), inside = new Set(tree);
    const hasCycle = graph.edges.length >= graph.nodes.length;
    for (const index of tree) {
      graph.edges[index].w = randomInteger(random, low,
        options.mode === 'unique' && hasCycle ? high - 1 : high);
    }
    const chords = shuffle(graph.edges.map((_, i) => i).filter(i => !inside.has(i)), random);
    chords.forEach((index, ordinal) => {
      const edge = graph.edges[index];
      const path = M.pathEdges(graph, tree, edge.u, edge.v);
      const maximum = Math.max(...path.map(i => graph.edges[i].w));
      if (options.mode === 'multiple' && ordinal === 0) edge.w = maximum;
      else edge.w = randomInteger(random, maximum + (options.mode === 'unique' ? 1 : 0), high);
    });
  }

  function generateCatalogue(rawOptions) {
    const options = normalizeOptions(rawOptions);
    // Exclude the count: extending a series preserves its existing graph IDs.
    const identity = JSON.stringify({vertices: options.vertices, edges: options.edges,
      family: options.family, weightMin: options.weightMin, weightMax: options.weightMax,
      level: options.level, mode: options.mode, seed: options.seed});
    const series = hash(identity).toString(16).padStart(8, '0');
    const graphs = [];
    for (let index = 0; index < options.count; index++) {
      const random = randomSource(identity + ':' + index);
      const host = hostGraph(options, random);
      const graph = {
        id: 'web_' + series + '_' + String(index + 1).padStart(3, '0'),
        level: options.level,
        name: {pl: names[options.family].pl + ' ' + (index + 1),
          en: names[options.family].en + ' ' + (index + 1)},
        nodes: host.nodes,
        edges: chooseEdges(host, options.edges, random),
        lesson: {
          pl: 'Połącz wszystkie punkty bez cykli, minimalizując sumę wag.',
          en: 'Connect every vertex without cycles while minimizing the total weight.'
        }
      };
      assignWeights(graph, options, random);
      graphs.push(graph);
    }
    const checked = M.validateCatalogue({version: 1,
      defaults: {language: options.language, automaticSum: options.automaticSum}, graphs});
    for (const graph of checked.graphs) {
      if ((options.mode === 'unique' && !graph.unique) ||
          (options.mode === 'multiple' && graph.unique)) throw new GeneratorError('internalMode');
    }
    checked.generator = {name: 'MST browser generator', version: 1, parameters: options};
    return withinSizeLimit(checked);
  }

  function withinSizeLimit(catalogue) {
    if (new TextEncoder().encode(JSON.stringify(catalogue, null, 2) + '\n').length > 5000000) {
      throw new GeneratorError('catalogueBytes');
    }
    return catalogue;
  }

  function validateCatalogue(raw) {
    const checked = M.validateCatalogue(raw);
    // Keep author and generator metadata while using the game's sanitized,
    // recomputed graph data for every field that affects play.
    const copy = JSON.parse(JSON.stringify(raw));
    return withinSizeLimit({...copy, ...checked,
      defaults: {...copy.defaults, ...checked.defaults},
      graphs: checked.graphs.map((graph, index) => {
        const source = copy.graphs[index];
        delete source.alternativeMST;
        return {...source, ...graph};
      })});
  }

  function mergeCatalogues(existing, additional) {
    const first = validateCatalogue(existing), second = validateCatalogue(additional);
    if (first.graphs.length + second.graphs.length > 500) throw new GeneratorError('catalogueLimit');
    const ids = new Set(first.graphs.map(graph => graph.id));
    for (const graph of second.graphs) {
      if (ids.has(graph.id)) throw new GeneratorError('duplicateId', {id: graph.id});
      ids.add(graph.id);
    }
    const merged = {...first, version: 1, defaults: first.defaults,
      graphs: first.graphs.concat(second.graphs)};
    const sources = [first, second].flatMap(catalogue => {
      if (!catalogue.generator) return [];
      if (catalogue.generator.name === 'MST catalogue merge' &&
          Array.isArray(catalogue.generator.sources)) return catalogue.generator.sources;
      return [catalogue.generator];
    });
    if (sources.length) merged.generator = {name: 'MST catalogue merge', version: 1, sources};
    return validateCatalogue(merged);
  }

  return Object.freeze({version: 1, families: families.slice(), GeneratorError,
    edgeBounds, normalizeOptions, generateCatalogue, mergeCatalogues,
    validateCatalogue});
});
