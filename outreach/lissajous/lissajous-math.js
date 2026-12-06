/* Harmonograph mathematical engine. © Paweł Dłotko.
 * Pure, deterministic functions; no browser or third-party dependencies.
 * u = elapsed X periods. Both decay constants are measured per X period.
 * freqX/freqY are observed oscillation frequencies, not undamped natural ones.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HarmonographMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LIMITS = Object.freeze({
    freqMin: 0.25, freqMax: 12,
    amplitudeMin: 0, amplitudeMax: 1,
    decayMin: 0, decayMax: 1,
    cyclesMin: 0.01, cyclesMax: 80,
    penWidthMin: 0.3, penWidthMax: 8,
    maxPoints: 120000, samplesPerCycle: 128, maxRatio: 48,
    canvasSize: 1000, canvasRadius: 420
  });

  const DEFAULTS = Object.freeze({
    freqX: 2, freqY: 3,
    phaseXDeg: 0, phaseYDeg: 35,
    amplitudeX: 1, amplitudeY: 0.9,
    decayX: 0.02, decayY: 0.02,
    cycles: 36, color: '#194e44', penWidth: 1.8
  });

  const GEOMETRY_KEYS = Object.freeze([
    'phaseXDeg', 'phaseYDeg', 'amplitudeX', 'amplitudeY',
    'decayX', 'decayY', 'cycles'
  ]);

  function number(value, name, fallback) {
    if (value === undefined) return fallback;
    if (typeof value !== 'number' &&
        !(typeof value === 'string' && value.trim().length > 0)) {
      throw new TypeError(name + ' must be a finite number.');
    }
    const n = Number(value);
    if (!Number.isFinite(n)) throw new TypeError(name + ' must be a finite number.');
    return n;
  }

  function bounded(raw, name, min, max) {
    const n = number(raw[name], name, DEFAULTS[name]);
    if (n < min || n > max) {
      throw new RangeError(name + ' must be between ' + min + ' and ' + max + '.');
    }
    return n;
  }

  function phase(value, name) {
    const n = number(value, name, DEFAULTS[name]);
    return ((n % 360) + 360) % 360;
  }

  function color(value) {
    const text = value === undefined ? DEFAULTS.color : value;
    if (typeof text !== 'string' || !/^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(text)) {
      throw new TypeError('color must be a hexadecimal RGB color.');
    }
    const hex = text.toLowerCase();
    return hex.length === 4 ? '#' + hex.slice(1).split('').map(c => c + c).join('') : hex;
  }

  function normalizeParams(raw) {
    if (raw === undefined) raw = {};
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new TypeError('Parameters must be an object.');
    }
    return {
      freqX: bounded(raw, 'freqX', LIMITS.freqMin, LIMITS.freqMax),
      freqY: bounded(raw, 'freqY', LIMITS.freqMin, LIMITS.freqMax),
      phaseXDeg: phase(raw.phaseXDeg, 'phaseXDeg'),
      phaseYDeg: phase(raw.phaseYDeg, 'phaseYDeg'),
      amplitudeX: bounded(raw, 'amplitudeX', LIMITS.amplitudeMin, LIMITS.amplitudeMax),
      amplitudeY: bounded(raw, 'amplitudeY', LIMITS.amplitudeMin, LIMITS.amplitudeMax),
      decayX: bounded(raw, 'decayX', LIMITS.decayMin, LIMITS.decayMax),
      decayY: bounded(raw, 'decayY', LIMITS.decayMin, LIMITS.decayMax),
      cycles: bounded(raw, 'cycles', LIMITS.cyclesMin, LIMITS.cyclesMax),
      color: color(raw.color),
      penWidth: bounded(raw, 'penWidth', LIMITS.penWidthMin, LIMITS.penWidthMax)
    };
  }

  function timingFor(p) {
    const ratio = p.freqY / p.freqX;
    const fastest = Math.max(1, ratio);
    const totalCyclesFastest = p.cycles * fastest;
    const segments = Math.max(1, Math.ceil(totalCyclesFastest * LIMITS.samplesPerCycle));
    const pointCount = segments + 1;
    const maxCycles = Math.min(LIMITS.cyclesMax,
      (LIMITS.maxPoints - 1) / (LIMITS.samplesPerCycle * fastest));
    return {
      ratio,
      cyclesX: p.cycles,
      cyclesY: p.cycles * ratio,
      totalCyclesFastest,
      segments,
      pointCount,
      maxCycles,
      samplesPerFastCycle: segments / totalCyclesFastest,
      overBudget: pointCount > LIMITS.maxPoints
    };
  }

  function getTiming(raw) {
    return timingFor(normalizeParams(raw));
  }

  function pointFor(p, u) {
    // Reduce each phase before multiplication by 2π. Both axes use the same u.
    const xPhase = 2 * Math.PI * ((u % 1) + p.phaseXDeg / 360);
    const yPhase = 2 * Math.PI * (((u * (p.freqY / p.freqX)) % 1) + p.phaseYDeg / 360);
    return {
      x: p.amplitudeX * Math.exp(-p.decayX * u) * Math.sin(xPhase),
      y: p.amplitudeY * Math.exp(-p.decayY * u) * Math.sin(yPhase)
    };
  }

  function pointAt(raw, u) {
    const p = normalizeParams(raw);
    u = number(u, 'u');
    if (u === undefined || u < 0 || u > 1000000) {
      throw new RangeError('u must be between 0 and 1000000 elapsed X periods.');
    }
    return pointFor(p, u);
  }

  function toCanvas(point, size) {
    size = number(size, 'size', LIMITS.canvasSize);
    if (size <= 0 || size > 100000) throw new RangeError('Canvas size must be positive and at most 100000.');
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new TypeError('A point must contain finite x and y coordinates.');
    }
    const radius = size * LIMITS.canvasRadius / LIMITS.canvasSize;
    return {x: size / 2 + radius * point.x, y: size / 2 - radius * point.y};
  }

  function generateCurve(raw) {
    const params = normalizeParams(raw);
    const timing = timingFor(params);
    if (timing.overBudget) {
      throw new RangeError('This ratio and duration require ' + timing.pointCount +
        ' points. Reduce cycles to at most ' + timing.maxCycles.toFixed(3) +
        ' (limit ' + LIMITS.maxPoints + ' points).');
    }
    const points = new Array(timing.pointCount);
    for (let i = 0; i <= timing.segments; i++) {
      // Explicit last point guarantees the exact requested terminal time.
      const u = i === timing.segments ? params.cycles : params.cycles * i / timing.segments;
      const point = pointFor(params, u);
      points[i] = {u, x: point.x, y: point.y};
    }
    return {params, points, timing};
  }

  function xml(text) {
    // Remove characters forbidden by XML 1.0 while retaining valid Unicode.
    return Array.from(String(text)).filter(ch => {
      const cp = ch.codePointAt(0);
      return cp === 9 || cp === 10 || cp === 13 ||
        (cp >= 32 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) && cp !== 0xfffe && cp !== 0xffff);
    }).join('').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function format(n) {
    return n.toFixed(6).replace(/\.?0+$/, '');
  }

  function sameGeometry(a, b) {
    return a.freqY / a.freqX === b.freqY / b.freqX &&
      GEOMETRY_KEYS.every(key => a[key] === b[key]);
  }

  function exportSVG(raw, suppliedCurve, options) {
    const p = normalizeParams(raw);
    const curve = suppliedCurve === undefined ? generateCurve(p) : suppliedCurve;
    const expected = timingFor(p);
    if (expected.overBudget) throw new RangeError('Curve exceeds the sampling point budget.');
    if (!curve || !curve.params || !Array.isArray(curve.points) ||
        !sameGeometry(p, normalizeParams(curve.params)) ||
        curve.points.length !== expected.pointCount ||
        curve.points[0].u !== 0 || curve.points[curve.points.length - 1].u !== p.cycles) {
      throw new TypeError('The supplied curve does not describe the complete current geometry.');
    }
    options = options || {};
    const title = options.title === undefined ? 'Harmonograph — Lissajous curve' : options.title;
    const description = options.description === undefined ?
      'Two orthogonal exponentially damped oscillations. Time is measured in X periods. © Paweł Dłotko.' : options.description;
    const path = new Array(curve.points.length);
    for (let i = 0; i < curve.points.length; i++) {
      const point = curve.points[i];
      if (!Number.isFinite(point.u) || Math.abs(point.x) > 1.000000000001 || Math.abs(point.y) > 1.000000000001) {
        throw new TypeError('The supplied curve contains an invalid point.');
      }
      const mapped = toCanvas(point);
      path[i] = (i === 0 ? 'M' : 'L') + format(mapped.x) + ' ' + format(mapped.y);
    }
    const metadata = {
      schemaVersion: 1,
      model: 'orthogonal-damped-sines',
      timeUnit: 'X oscillation periods',
      formula: 'x=Ax*exp(-decayX*u)*sin(2*pi*u+phaseX); y=Ay*exp(-decayY*u)*sin(2*pi*(freqY/freqX)*u+phaseY)',
      phaseUnit: 'degrees in params; radians in formula',
      params: p,
      sampledPoints: curve.points.length,
      samplesPerFastCycle: expected.samplesPerFastCycle
    };
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" role="img" aria-labelledby="title desc">\n' +
      '  <title id="title">' + xml(title) + '</title>\n' +
      '  <desc id="desc">' + xml(description) + '</desc>\n' +
      '  <metadata>' + xml(JSON.stringify(metadata)) + '</metadata>\n' +
      '  <rect width="1000" height="1000" fill="#ffffff"/>\n' +
      '  <path d="' + path.join(' ') + '" fill="none" stroke="' + p.color +
      '" stroke-width="' + format(p.penWidth) + '" stroke-linecap="round" stroke-linejoin="round"/>\n' +
      '</svg>\n';
  }

  return Object.freeze({
    version: '1.0.0', LIMITS, DEFAULTS,
    normalizeParams, pointAt, toCanvas, getTiming, generateCurve, exportSVG
  });
});
