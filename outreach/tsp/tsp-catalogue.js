/* Catalogue contract shared by default loading and local JSON import. */
(function (root) {
  'use strict';
  const MAX_BYTES = 2 * 1024 * 1024;
  const levels = ['warmup', 'classic', 'hard', 'expert'];
  function fail(message) { throw new Error(message); }
  function object(value, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(label + ': expected an object.');
  }
  function string(value, label, max) {
    if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f]/.test(value)) fail(label + ': invalid text.');
    return value;
  }
  function validate(raw) {
    object(raw, 'Catalogue');
    const encoded = JSON.stringify(raw, function (key, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) fail('JSON numbers must be finite.');
      return value;
    });
    if (new TextEncoder().encode(encoded).length > MAX_BYTES) fail('JSON exceeds the 2 MB limit.');
    if (raw.version !== undefined && raw.version !== 1) fail('Unsupported catalogue version.');
    if (!Array.isArray(raw.cities) || raw.cities.length < 3 || raw.cities.length > 50) fail('Catalogue needs 3–50 cities.');
    if (!Array.isArray(raw.challenges) || !raw.challenges.length || raw.challenges.length > 250) fail('Catalogue needs 1–250 boards.');
    const names = new Set(), coordinates = new Set();
    const cities = raw.cities.map(function (p) {
      object(p, 'City'); string(p.name, 'City name', 80);
      if (names.has(p.name)) fail('Duplicate city name: ' + p.name);
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 30 || p.x > 730 || p.y < 30 || p.y > 650) fail('City coordinates must be within x=30…730, y=30…650.');
      const position = p.x + ',' + p.y;
      if (coordinates.has(position)) fail('Two cities cannot occupy the same point.');
      names.add(p.name); coordinates.add(position);
      return { name: p.name, x: p.x, y: p.y };
    });
    const ids = new Set();
    const challenges = raw.challenges.map(function (c) {
      object(c, 'Board');
      if (typeof c.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(c.id) || c.id === 'random' || ids.has(c.id)) fail('Board IDs must be unique; "random" is reserved.');
      ids.add(c.id);
      if (!Array.isArray(c.cities) || c.cities.length < 3 || c.cities.length > 16 || new Set(c.cities).size !== c.cities.length || c.cities.some(function (name) { return !names.has(name); })) fail('A board needs 3–16 distinct catalogue cities.');
      if (!c.cities.includes(c.start) || !c.cities.includes(c.end)) fail('Start and finish must belong to the board.');
      if (!levels.includes(c.difficulty)) fail('Unknown difficulty level.');
      if (!Number.isFinite(c.defaultSlack) || c.defaultSlack < 0 || c.defaultSlack > 80 || c.defaultSlack % 5 !== 0) fail('Extra string must be 0…80%, in steps of 5%.');
      ['titlePL','titleEN','aimPL','aimEN'].forEach(function (key) { string(c[key], key, key.startsWith('aim') ? 500 : 160); });
      return { ...c, cities: c.cities.slice() };
    });
    if (typeof raw.outline !== 'string' || raw.outline.length > 32000 || /[^MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]/.test(raw.outline)) fail('Invalid SVG outline.');
    const mapKind = raw.mapKind || 'poland';
    if (!['poland','custom'].includes(mapKind)) fail('mapKind must be poland or custom.');
    if (raw.name !== undefined) {
      object(raw.name, 'Map name'); string(raw.name.pl, 'Map name PL', 160); string(raw.name.en, 'Map name EN', 160);
    }
    if (raw.defaultChallenge !== undefined && !ids.has(raw.defaultChallenge)) fail('defaultChallenge must name an existing board.');
    return { ...raw, version: 1, mapKind: mapKind, cities: cities, challenges: challenges, defaultChallenge: raw.defaultChallenge || challenges[0].id };
  }
  function parse(text) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_BYTES) fail('JSON exceeds the 2 MB limit.');
    return validate(JSON.parse(text));
  }
  root.TSPCatalogue = Object.freeze({ validate: validate, parse: parse, MAX_BYTES: MAX_BYTES });
})(typeof globalThis !== 'undefined' ? globalThis : window);
