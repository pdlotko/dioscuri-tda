/* Catalogue contract: parameters and time units match HarmonographMath. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./lissajous-math.js'));
  else root.LissajousCatalogue = factory(root.HarmonographMath);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (M) {
  'use strict';
  const MODEL = 'two-damped-orthogonal-oscillators-v1';
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  function parameters(raw) {
    if (!object(raw)) throw new TypeError('params must be an object');
    if (Object.keys(raw).some(key => !Object.hasOwn(M.DEFAULTS, key)) || typeof raw.color !== 'string') throw new TypeError('invalid parameter keys or color');
    for (const key of Object.keys(M.DEFAULTS)) {
      if (key !== 'color' && (typeof raw[key] !== 'number' || !Number.isFinite(raw[key]))) throw new TypeError(key + ' must be finite');
    }
    const result = M.normalizeParams(raw);
    if (M.getTiming(result).overBudget) throw new RangeError('curve exceeds 120000 points');
    return result;
  }
  function validate(raw) {
    if (!object(raw) || raw.schemaVersion !== 1 || raw.kind !== 'lissajous-catalogue' || raw.model !== MODEL || raw.timeUnit !== 'X-periods') throw new TypeError('not a Lissajous catalogue');
    const defaults = parameters(raw.defaults);
    if (typeof raw.separateDecay !== 'boolean') throw new TypeError('separateDecay must be boolean');
    if (!raw.separateDecay && defaults.decayX !== defaults.decayY) throw new TypeError('linked damping must match');
    if (!Array.isArray(raw.presets) || raw.presets.length < 1 || raw.presets.length > 50) throw new RangeError('1..50 presets required');
    const ids = new Set();
    const presets = raw.presets.map(preset => {
      if (!object(preset) || typeof preset.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(preset.id) || ids.has(preset.id)) throw new TypeError('invalid or duplicate preset id');
      ids.add(preset.id);
      if (!object(preset.name) || !['pl','en'].every(key => typeof preset.name[key] === 'string' && preset.name[key].trim().length > 0 && preset.name[key].length <= 120)) throw new TypeError('PL and EN names required');
      if ('preservePen' in preset && typeof preset.preservePen !== 'boolean') throw new TypeError('preservePen must be boolean');
      const params = parameters(preset.params);
      if (typeof preset.separateDecay !== 'boolean' || (!preset.separateDecay && params.decayX !== params.decayY)) throw new TypeError('invalid damping mode');
      return {...preset, name:{...preset.name}, params};
    });
    return {...raw, defaults, presets};
  }
  return Object.freeze({MODEL, parameters, validate});
});
