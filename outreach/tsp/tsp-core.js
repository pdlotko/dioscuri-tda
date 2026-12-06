/* Exact and heuristic TSP helpers. No network, DOM, or external dependencies. */
(function (root) {
  'use strict';
  var MAX_N = 16;

  function checkMatrix(matrix) {
    var n = matrix && matrix.length;
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) {
      throw new RangeError('A distance matrix must contain 1 to ' + MAX_N + ' cities.');
    }
    for (var i = 0; i < n; i++) {
      if (!matrix[i] || matrix[i].length !== n) throw new TypeError('The distance matrix must be square.');
      for (var j = 0; j < n; j++) {
        if (!Number.isFinite(matrix[i][j]) || matrix[i][j] < 0) {
          throw new TypeError('Distances must be finite and nonnegative.');
        }
      }
    }
    for (var a = 0; a < n; a++) {
      for (var b = 0; b < a; b++) {
        if (Math.abs(matrix[a][b] - matrix[b][a]) > 1e-10 * Math.max(1, matrix[a][b], matrix[b][a])) {
          throw new TypeError('The distance matrix must be symmetric.');
        }
      }
    }
    return n;
  }

  function checkIndex(index, n) {
    if (!Number.isInteger(index) || index < 0 || index >= n) throw new RangeError('Invalid city index.');
  }

  function distanceMatrix(points) {
    if (!Array.isArray(points) || points.length < 1 || points.length > MAX_N) {
      throw new RangeError('Supply 1 to ' + MAX_N + ' points.');
    }
    var n = points.length;
    var matrix = Array.from({ length: n }, function () { return Array(n).fill(0); });
    for (var i = 0; i < n; i++) {
      if (!points[i] || !Number.isFinite(points[i].x) || !Number.isFinite(points[i].y)) {
        throw new TypeError('Each point needs finite x and y coordinates.');
      }
      for (var j = 0; j < i; j++) {
        var d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
        if (!Number.isFinite(d)) throw new RangeError('Coordinates are too large.');
        matrix[i][j] = matrix[j][i] = d;
      }
    }
    return matrix;
  }

  function lengthUnchecked(route, matrix) {
    var length = 0;
    for (var i = 1; i < route.length; i++) length += matrix[route[i - 1]][route[i]];
    if (!Number.isFinite(length)) throw new RangeError('Route length exceeds the numeric range.');
    return length;
  }

  function routeLength(route, matrix) {
    var n = checkMatrix(matrix);
    if (!Array.isArray(route)) throw new TypeError('A route must be an array of city indices.');
    route.forEach(function (city) { checkIndex(city, n); });
    return lengthUnchecked(route, matrix);
  }

  /* Held-Karp dynamic programming. A cycle explicitly repeats its start.
     For a path, the fixed endpoint is excluded from intermediate states.
     Time O(n^2 2^n); memory O(n 2^n), bounded here by MAX_N. */
  function solveExact(matrix, start, end) {
    var n = checkMatrix(matrix);
    checkIndex(start, n);
    checkIndex(end, n);
    var nodes = [];
    for (var city = 0; city < n; city++) {
      if (city !== start && (start === end || city !== end)) nodes.push(city);
    }
    var m = nodes.length;
    if (!m) return { route: [start, end], length: matrix[start][end] };
    var count = 1 << m;
    var dp = new Float64Array(count * m);
    var previous = new Int8Array(count * m);
    dp.fill(Infinity);
    previous.fill(-1);
    for (var j = 0; j < m; j++) dp[(1 << j) * m + j] = matrix[start][nodes[j]];

    for (var mask = 1; mask < count; mask++) {
      var offset = mask * m;
      for (var last = 0; last < m; last++) {
        if (!(mask & (1 << last))) continue;
        var distance = dp[offset + last];
        if (!Number.isFinite(distance)) continue;
        for (var next = 0; next < m; next++) {
          if (mask & (1 << next)) continue;
          var index = (mask | (1 << next)) * m + next;
          var candidate = distance + matrix[nodes[last]][nodes[next]];
          if (candidate < dp[index]) {
            dp[index] = candidate;
            previous[index] = last;
          }
        }
      }
    }

    var full = count - 1;
    var best = Infinity;
    var tail = -1;
    for (var k = 0; k < m; k++) {
      var value = dp[full * m + k] + matrix[nodes[k]][end];
      if (value < best) { best = value; tail = k; }
    }
    if (tail === -1) throw new RangeError('Route length exceeds the numeric range.');
    var reversed = [];
    var remaining = full;
    while (tail !== -1) {
      reversed.push(nodes[tail]);
      var predecessor = previous[remaining * m + tail];
      remaining ^= 1 << tail;
      tail = predecessor;
    }
    var route = [start].concat(reversed.reverse(), [end]);
    return { route: route, length: lengthUnchecked(route, matrix) };
  }

  /* Fast heuristic: a fixed finish is reserved for the final step. */
  function nearestNeighbor(matrix, start, end) {
    var n = checkMatrix(matrix);
    checkIndex(start, n);
    checkIndex(end, n);
    var available = [];
    for (var i = 0; i < n; i++) {
      if (i !== start && (start === end || i !== end)) available.push(i);
    }
    var route = [start];
    while (available.length) {
      var current = route[route.length - 1];
      var choice = 0;
      for (var j = 1; j < available.length; j++) {
        if (matrix[current][available[j]] < matrix[current][available[choice]]) choice = j;
      }
      route.push(available.splice(choice, 1)[0]);
    }
    route.push(end);
    return { route: route, length: lengthUnchecked(route, matrix) };
  }

  /* One best 2-opt move, with both endpoints fixed. No optimum guarantee. */
  function improve2Opt(route, matrix) {
    var originalLength = routeLength(route, matrix);
    var tolerance = 1e-10 * Math.max(1, originalLength);
    var bestGain = tolerance;
    var bestI = -1;
    var bestJ = -1;
    for (var i = 1; i < route.length - 2; i++) {
      for (var j = i + 1; j < route.length - 1; j++) {
        var a = route[i - 1], b = route[i], c = route[j], d = route[j + 1];
        var gain = matrix[a][b] + matrix[c][d] - matrix[a][c] - matrix[b][d];
        if (gain > bestGain) { bestGain = gain; bestI = i; bestJ = j; }
      }
    }
    if (bestI === -1) return { route: route.slice(), length: originalLength, gain: 0, changed: false };
    var improved = route.slice(0, bestI)
      .concat(route.slice(bestI, bestJ + 1).reverse(), route.slice(bestJ + 1));
    var newLength = lengthUnchecked(improved, matrix);
    var actualGain = originalLength - newLength;
    if (actualGain <= tolerance) return { route: route.slice(), length: originalLength, gain: 0, changed: false };
    return { route: improved, length: newLength, gain: actualGain, changed: true };
  }

  root.TSPCore = Object.freeze({
    MAX_N: MAX_N,
    distanceMatrix: distanceMatrix,
    routeLength: routeLength,
    solveExact: solveExact,
    nearestNeighbor: nearestNeighbor,
    improve2Opt: improve2Opt
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);

/* Finite-string model. Coordinates supplied to preview use the matrix's units. */
(function (root) {
  'use strict';
  var RELATIVE_TOLERANCE = 1e-10;

  function validIndex(index, n) {
    return Number.isInteger(index) && index >= 0 && index < n;
  }

  function copyMatrix(source) {
    var n = source && source.length;
    if (!Number.isInteger(n) || n < 1) throw new TypeError('A nonempty distance matrix is required.');
    var matrix = [];
    for (var i = 0; i < n; i++) {
      if (!source[i] || source[i].length !== n) throw new TypeError('The distance matrix must be square.');
      matrix[i] = [];
      for (var j = 0; j < n; j++) {
        var distance = source[i][j];
        if (!Number.isFinite(distance) || distance < 0) throw new TypeError('Distances must be finite and nonnegative.');
        matrix[i][j] = distance;
      }
      if (matrix[i][i] !== 0) throw new TypeError('A city must have zero distance from itself.');
    }
    for (var a = 0; a < n; a++) {
      for (var b = 0; b < a; b++) {
        var tolerance = RELATIVE_TOLERANCE * Math.max(1, matrix[a][b], matrix[b][a]);
        if (Math.abs(matrix[a][b] - matrix[b][a]) > tolerance) throw new TypeError('Distances must be symmetric.');
      }
    }
    return matrix;
  }

  function createGame(config) {
    if (!config || typeof config !== 'object') throw new TypeError('Game configuration is required.');
    var matrix = copyMatrix(config.matrix);
    var n = matrix.length;
    var start = config.start;
    var end = config.end;
    var budget = config.budget;
    if (!validIndex(start, n) || !validIndex(end, n)) throw new RangeError('Invalid start or finish.');
    if (!Number.isFinite(budget) || budget < 0) throw new RangeError('String length must be finite and nonnegative.');
    var route = [start];
    var length = 0;
    var cycle = start === end;

    function remaining() { return Math.max(0, budget - length); }
    function complete() {
      return cycle ? route.length === n + 1 && route[route.length - 1] === start
        : route.length === n && route[route.length - 1] === end;
    }
    function snapshot() {
      var done = complete();
      var visited = route.length - (cycle && done ? 1 : 0);
      return Object.freeze({
        route: Object.freeze(route.slice()),
        length: length,
        committedLength: length,
        remaining: remaining(),
        budget: budget,
        complete: done,
        start: start,
        end: end,
        current: route[route.length - 1],
        cityCount: n,
        visitedCount: visited,
        remainingCities: n - visited,
        cycle: cycle
      });
    }
    function result(ok, reason, extra) {
      return Object.freeze(Object.assign({ ok: ok, reason: reason, state: snapshot() }, extra || {}));
    }
    function recalculate() {
      length = 0;
      for (var i = 1; i < route.length; i++) length += matrix[route[i - 1]][route[i]];
    }
    function unwind() {
      if (route.length <= 1) return result(false, 'at-start');
      route.pop();
      recalculate();
      return result(true, 'unwound');
    }
    function append(index) {
      if (!validIndex(index, n)) return result(false, 'invalid-city');
      var current = route[route.length - 1];
      var previous = route.length > 1 ? route[route.length - 2] : -1;
      if (complete()) {
        if (index === previous) return unwind();
        return result(false, 'complete');
      }
      // A legal final return wins over undo for the two-city cycle.
      var closesCycle = cycle && index === start && route.length === n;
      if (!closesCycle) {
        if (index === current) return result(false, 'current-city');
        if (index === previous) return unwind();
        if (cycle && index === start) return result(false, 'premature-close');
        if (route.indexOf(index) !== -1) return result(false, 'already-visited');
        if (!cycle && index === end && route.length !== n - 1) return result(false, 'finish-too-early');
      }
      var segment = matrix[current][index];
      var candidateLength = length + segment;
      var tolerance = RELATIVE_TOLERANCE * Math.max(1, budget, length, segment);
      if (!Number.isFinite(candidateLength) || candidateLength > budget + tolerance) {
        return result(false, 'too-long', { needed: segment, available: remaining() });
      }
      route.push(index);
      length = candidateLength;
      return result(true, complete() ? (cycle ? 'closed' : 'finished') : 'attached', { segmentLength: segment });
    }
    function rewindTo(position) {
      if (!Number.isInteger(position) || position < 0 || position >= route.length) {
        return result(false, 'invalid-position');
      }
      if (position === route.length - 1) return result(true, 'unchanged');
      route = route.slice(0, position + 1);
      recalculate();
      return result(true, 'rewound');
    }
    function setBudget(value) {
      if (!Number.isFinite(value) || value < 0) return result(false, 'invalid-budget');
      if (value === budget) return result(true, 'unchanged');
      if (value + RELATIVE_TOLERANCE * Math.max(1, value, length) < length) {
        return result(false, 'budget-below-used', { minimum: length });
      }
      budget = value;
      return result(true, 'budget-set');
    }
    function preview(pointer, points) {
      if (!pointer || !Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) {
        throw new TypeError('Preview needs a finite pointer position.');
      }
      if (!Array.isArray(points) || points.length !== n) throw new TypeError('Preview needs one point per city.');
      var point = points[route[route.length - 1]];
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
        throw new TypeError('The current city needs finite coordinates.');
      }
      var dx = pointer.x - point.x;
      var dy = pointer.y - point.y;
      var requestedDistance = Math.hypot(dx, dy);
      if (!Number.isFinite(requestedDistance)) throw new RangeError('Preview coordinates exceed the numeric range.');
      var available = remaining();
      var actualDistance = Math.min(requestedDistance, available);
      var ratio = requestedDistance > 0 ? actualDistance / requestedDistance : 0;
      var tolerance = RELATIVE_TOLERANCE * Math.max(1, budget, requestedDistance);
      var endpoint = Object.freeze({ x: point.x + dx * ratio, y: point.y + dy * ratio });
      return Object.freeze({
        anchor: Object.freeze({ x: point.x, y: point.y }),
        requested: Object.freeze({ x: pointer.x, y: pointer.y }),
        endpoint: endpoint,
        requestedDistance: requestedDistance,
        actualDistance: actualDistance,
        remaining: Math.max(0, available - actualDistance),
        committedRemaining: available,
        taut: requestedDistance > 0 && requestedDistance >= available - tolerance,
        clamped: requestedDistance > available,
        canReach: requestedDistance <= available + tolerance,
        complete: complete()
      });
    }
    var game = {
      append: append,
      unwind: unwind,
      rewindTo: rewindTo,
      setBudget: setBudget,
      preview: preview,
      getState: snapshot
    };
    Object.defineProperty(game, 'state', { enumerable: true, get: snapshot });
    return Object.freeze(game);
  }

  root.TSPRope = Object.freeze({ createGame: createGame });
})(typeof globalThis !== 'undefined' ? globalThis : window);
