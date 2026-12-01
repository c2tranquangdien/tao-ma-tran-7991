/* True/False scoring rules shared by the renderer and unit tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MEPTrueFalseScoring = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_CUMULATIVE = Object.freeze({ 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 });
  const round = value => Math.round((Number(value) + Number.EPSILON) * 1000) / 1000;
  const finite = value => Number.isFinite(Number(value));
  const clampPositive = (value, fallback) => finite(value) && Number(value) > 0 ? round(value) : fallback;

  function normalize(config = {}) {
    const source = config && typeof config === 'object' ? config : {};
    const out = { ...source };
    const mode = source.scoringMode || (source.scoringMethod === 'method2' ? 'cumulative' : 'perQuestion');
    out.scoringMode = mode === 'cumulative' ? 'cumulative' : 'perQuestion';
    out.method = 'trueFalse';

    if (out.scoringMode === 'cumulative') {
      const old = source.rubric && typeof source.rubric === 'object' ? source.rubric : null;
      let values = old
        ? [1, 2, 3, 4].map(i => finite(old[i]) ? Number(old[i]) : Number(DEFAULT_CUMULATIVE[i]))
        : [1, 2, 3, 4].map(i => Number(DEFAULT_CUMULATIVE[i]));
      // Migrate the previous built-in 0.125 / 0.25 / 0.5 / 1.0 scale to the requested 0.1 / 0.25 / 0.5 / 1.0 scale.
      if (values.every((v, i) => Math.abs(v - [0, 0.125, 0.25, 0.5, 1][i + 1]) < 0.000001)) {
        values = [0.1, 0.25, 0.5, 1.0];
      }
      if (values.some(v => v < 0) || values.some((v, i) => i > 0 && v < values[i - 1])) {
        values = [1, 2, 3, 4].map(i => Number(DEFAULT_CUMULATIVE[i]));
      }
      out.rubric = { 0: 0, 1: round(values[0]), 2: round(values[1]), 3: round(values[2]), 4: round(values[3]) };
      out.points = round(values[3]);
      out.scoringMethod = 'method2';
    } else {
      out.points = clampPositive(source.points, 1);
      out.rubric = {
        0: 0,
        1: round(out.points / 4),
        2: round(out.points / 2),
        3: round(out.points * 3 / 4),
        4: out.points
      };
      out.scoringMethod = 'method1';
    }
    return out;
  }

  function build(mode, pointPerQuestion, cumulativeValues) {
    if (mode === 'cumulative') {
      const values = Array.isArray(cumulativeValues) ? cumulativeValues.map(Number) : [];
      if (values.length !== 4 || values.some(v => !Number.isFinite(v) || v < 0)) {
        return { ok: false, error: 'Vui lòng nhập đủ 4 mức điểm hợp lệ, không âm.' };
      }
      if (values[3] <= 0) return { ok: false, error: 'Mức đúng cả 4 ý phải lớn hơn 0 điểm.' };
      if (values.some((v, i) => i > 0 && v < values[i - 1])) {
        return { ok: false, error: 'Điểm lũy kế phải tăng hoặc giữ nguyên theo số ý đúng.' };
      }
      const rubric = { 0: 0, 1: round(values[0]), 2: round(values[1]), 3: round(values[2]), 4: round(values[3]) };
      return { ok: true, config: { method: 'trueFalse', scoringMode: 'cumulative', scoringMethod: 'method2', points: rubric[4], rubric } };
    }

    const points = Number(pointPerQuestion);
    if (!Number.isFinite(points) || points <= 0) {
      return { ok: false, error: 'Điểm/câu phải là số lớn hơn 0.' };
    }
    const p = round(points);
    return {
      ok: true,
      config: {
        method: 'trueFalse', scoringMode: 'perQuestion', scoringMethod: 'method1', points: p,
        rubric: { 0: 0, 1: round(p / 4), 2: round(p / 2), 3: round(p * 3 / 4), 4: p }
      }
    };
  }

  return { DEFAULT_CUMULATIVE, normalize, build, round };
});
