/* Catalogue contract shared by the default loader and local JSON import. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GaltonCatalogue = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LIMITS = Object.freeze({bins:[2,61],probability:[0,100],rate:[1,300],total:[1,100000]});
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  function parameters(raw, complete) {
    if (!object(raw)) throw new TypeError('parameters must be an object');
    if (Object.keys(raw).some(key => !Object.hasOwn(LIMITS, key))) throw new TypeError('unknown parameter');
    const result = {};
    for (const [key, [min, max]] of Object.entries(LIMITS)) {
      if (!(key in raw) && !complete) continue;
      if (!Number.isInteger(raw[key]) || raw[key] < min || raw[key] > max) throw new RangeError(key + ': ' + min + '..' + max);
      result[key] = raw[key];
    }
    if (!Object.keys(result).length) throw new TypeError('empty parameters');
    return result;
  }
  function validate(raw) {
    if (!object(raw) || raw.schemaVersion !== 1 || raw.kind !== 'galton-catalogue') throw new TypeError('not a Galton catalogue');
    const defaults = parameters(raw.defaults, true);
    if (!Array.isArray(raw.presets) || raw.presets.length < 1 || raw.presets.length > 100) throw new RangeError('1..100 presets required');
    const ids = new Set();
    const presets = raw.presets.map(preset => {
      if (!object(preset) || typeof preset.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(preset.id) || ids.has(preset.id)) throw new TypeError('invalid or duplicate preset id');
      ids.add(preset.id);
      if (!object(preset.name) || !['pl','en'].every(key => typeof preset.name[key] === 'string' && preset.name[key].trim().length > 0 && preset.name[key].length <= 120)) throw new TypeError('PL and EN names required');
      return {...preset, name:{...preset.name}, parameters:parameters(preset.parameters, false)};
    });
    return {...raw, defaults, presets};
  }
  return Object.freeze({LIMITS, parameters, validate});
});
