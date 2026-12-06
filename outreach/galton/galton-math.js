/* Pure mathematics for a Galton board; no DOM and no external dependencies. */
(function (root) {
  'use strict';

  const SQRT_2PI = Math.sqrt(2 * Math.PI);

  function checkTrials(n) {
    if (!Number.isInteger(n) || n < 0) throw new RangeError('n must be a nonnegative integer');
  }

  function checkProbability(p) {
    if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError('p must be in [0, 1]');
  }

  function checkGaussian(mean, sd) {
    if (!Number.isFinite(mean) || !Number.isFinite(sd) || sd < 0) {
      throw new RangeError('mean must be finite and sd must be finite and nonnegative');
    }
  }

  /** P(K=k), k=0,...,n. Recurrence starts at a mode to avoid underflow. */
  function binomialPMF(n, p) {
    checkTrials(n);
    checkProbability(p);
    const weights = Array(n + 1).fill(0);
    if (p === 0 || n === 0) { weights[0] = 1; return weights; }
    if (p === 1) { weights[n] = 1; return weights; }
    const q = 1 - p;
    const mode = Math.min(n, Math.floor((n + 1) * p));
    weights[mode] = 1;
    for (let k = mode; k > 0; --k) {
      weights[k - 1] = weights[k] * (k / (n - k + 1)) * (q / p);
    }
    for (let k = mode; k < n; ++k) {
      weights[k + 1] = weights[k] * ((n - k) / (k + 1)) * (p / q);
    }
    const sum = weights.reduce((a, b) => a + b, 0);
    return weights.map(value => value / sum);
  }

  /** Each entry is the cumulative number of right turns after that many rows. */
  function samplePath(n, p, rng = Math.random) {
    checkTrials(n);
    checkProbability(p);
    const path = Array(n + 1);
    path[0] = 0;
    let bin = 0;
    for (let i = 1; i <= n; ++i) {
      if (rng() < p) ++bin;
      path[i] = bin;
    }
    return {path, bin};
  }

  /**
   * Moments of observed integer bin positions k, with bin width 1.
   * Mean and variance also give the Gaussian MLE. Skewness is the moment
   * coefficient m3 / m2^(3/2), without a finite-sample bias correction.
   */
  function stats(counts) {
    let N = 0;
    let sum = 0;
    for (let k = 0; k < counts.length; ++k) {
      const count = counts[k];
      if (!Number.isFinite(count) || count < 0 || !Number.isInteger(count)) {
        throw new RangeError('counts must be nonnegative finite integers');
      }
      N += count;
      sum += k * count;
    }
    if (N === 0) {
      return {N: 0, mean: null, variance: null, sd: null,
        unbiasedVariance: null, sampleVariance: null, sampleSd: null,
        thirdCentralMoment: null, skewness: null};
    }
    const mean = sum / N;
    let sumSquares = 0;
    let sumCubes = 0;
    for (let k = 0; k < counts.length; ++k) {
      const offset = k - mean;
      sumSquares += counts[k] * offset ** 2;
      sumCubes += counts[k] * offset ** 3;
    }
    const variance = sumSquares / N;
    const thirdCentralMoment = sumCubes / N;
    const skewness = variance > 0 ? thirdCentralMoment / (variance ** 1.5) : null;
    const unbiasedVariance = N > 1 ? sumSquares / (N - 1) : null;
    return {N, mean, variance, sd: Math.sqrt(variance), unbiasedVariance,
      sampleVariance: unbiasedVariance,
      sampleSd: unbiasedVariance === null ? null : Math.sqrt(unbiasedVariance),
      thirdCentralMoment, skewness};
  }

  /**
   * Fit Bin(n,p) with known n=number of bins minus one.
   * The MLE pHat=sum(k*count[k])/(n*N) is estimated from the observed balls,
   * not copied from the simulation setting. Its probabilities are discrete
   * bin masses; joining their plot points does not create a continuous PDF.
   * For n=0, the sole bin identifies the distribution but not p.
   */
  function fitBinomial(counts) {
    const n = counts.length - 1;
    checkTrials(n);
    const observed = stats(counts);
    const N = observed.N;
    if (N === 0) {
      return {N, n, pHat: null, mean: null, variance: null, sd: null,
        skewness: null, probabilities: null};
    }
    if (n === 0) {
      return {N, n, pHat: null, mean: 0, variance: 0, sd: 0,
        skewness: null, probabilities: [1]};
    }
    const pHat = Math.max(0, Math.min(1, observed.mean / n));
    const mean = n * pHat;
    const variance = n * pHat * (1 - pHat);
    const sd = Math.sqrt(variance);
    const skewness = sd > 0 ? (1 - 2 * pHat) / sd : null;
    return {N, n, pHat, mean, variance, sd, skewness,
      probabilities: binomialPMF(n, pHat)};
  }

  // Accurate rational approximation to the upper standard-normal tail for z >= 0.
  // The continued fraction avoids overflow or cancellation for large positive z.
  function standardNormalTail(z) {
    if (z === 0) return 0.5;
    if (z > 38) return 0;
    const e = Math.exp(-z * z / 2);
    if (z < 7.07106781186547) {
      const numerator = ((((((0.0352624965998911 * z + 0.700383064443688) * z
        + 6.37396220353165) * z + 33.912866078383) * z + 112.079291497871) * z
        + 221.213596169931) * z + 220.206867912376);
      const denominator = (((((((0.0883883476483184 * z + 1.75566716318264) * z
        + 16.064177579207) * z + 86.7807322029461) * z + 296.564248779674) * z
        + 637.333633378831) * z + 793.826512519948) * z + 440.413735824752);
      return e * numerator / denominator;
    }
    const denominator = z + 1 / (z + 2 / (z + 3 / (z + 4 / (z + 0.65))));
    return e / denominator / SQRT_2PI;
  }

  /** sd=0 is a point mass, so it has no ordinary finite Gaussian density. */
  function normalPDF(x, mean, sd) {
    checkGaussian(mean, sd);
    if (sd === 0) return NaN;
    const z = (x - mean) / sd;
    return Math.exp(-z * z / 2) / (sd * SQRT_2PI);
  }

  /** At sd=0, return the CDF of a point mass at mean. */
  function normalCDF(x, mean, sd) {
    checkGaussian(mean, sd);
    if (Number.isNaN(x)) return NaN;
    if (sd === 0) return x < mean ? 0 : 1;
    const z = (x - mean) / sd;
    const tail = standardNormalTail(Math.abs(z));
    return z <= 0 ? tail : 1 - tail;
  }

  function normalIntervalProbability(a, b, mean, sd) {
    if (sd === 0) return normalCDF(b, mean, sd) - normalCDF(a, mean, sd);
    const za = (a - mean) / sd;
    const zb = (b - mean) / sd;
    if (za >= 0) return standardNormalTail(za) - standardNormalTail(zb);
    if (zb <= 0) return standardNormalTail(-zb) - standardNormalTail(-za);
    return 1 - standardNormalTail(-za) - standardNormalTail(zb);
  }

  /**
   * Continuity-corrected expectations in bins [k-1/2,k+1/2], k=0,...,n.
   * Do NOT renormalize: an untruncated Gaussian can put mass outside the board.
   * The outside probability is exposed explicitly rather than hidden.
   */
  function normalBinCounts(n, N, mean, sd) {
    checkTrials(n);
    checkGaussian(mean, sd);
    if (!Number.isFinite(N) || N < 0) throw new RangeError('N must be finite and nonnegative');
    const probabilities = Array.from({length: n + 1}, (_, k) =>
      Math.max(0, normalIntervalProbability(k - 0.5, k + 0.5, mean, sd)));
    const zLeft = sd === 0 ? 0 : (-0.5 - mean) / sd;
    const zRight = sd === 0 ? 0 : (n + 0.5 - mean) / sd;
    const leftOutside = zLeft <= 0 ? standardNormalTail(-zLeft)
      : 1 - standardNormalTail(zLeft);
    const rightOutside = zRight >= 0 ? standardNormalTail(zRight)
      : 1 - standardNormalTail(-zRight);
    const outsideProbability = sd === 0
      ? ((mean <= -0.5 || mean > n + 0.5) ? 1 : 0)
      : leftOutside + rightOutside;
    const outside = Math.max(0, Math.min(1, outsideProbability));
    return {counts: probabilities.map(value => N * value), probabilities,
      outsideProbability: outside, outsideCount: N * outside};
  }

  /** Heuristic for the normal approximation to Bin(n,p), NOT a goodness-of-fit test. */
  function approximationDiagnostic(n, p) {
    checkTrials(n);
    checkProbability(p);
    const np = n * p;
    const nq = n * (1 - p);
    const minExpected = Math.min(np, nq);
    const level = minExpected === 0 ? 'degenerate' : minExpected < 5 ? 'poor'
      : minExpected < 10 ? 'borderline' : 'reasonable';
    return {np, nq, minExpected, level};
  }

  const api = Object.freeze({binomialPMF, samplePath, stats, fitBinomial, normalPDF, normalCDF,
    normalBinCounts, approximationDiagnostic});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.GaltonMath = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
