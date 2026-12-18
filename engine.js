// Same code runs in a plain browser and in Node. No server and no third-party ML runtime.
const RewriteLab = ((base, corpus) => {
  const { train, rows, topics, features } = base;
  const { roman, cases } = corpus;
  const seed = Object.freeze(
    rows.map(({ text, topic }, i) => Object.freeze({ topic, text, roman: roman[i] })),
  );
  const labels = topics.map((t) => t[0]);
  const words = (t) =>
    t
      .normalize("NFC")
      .replace(/[\u200b-\u200d\ufeff]/g, "")
      .toLowerCase()
      .match(/[a-z]+|[\u0980-\u09e5\u09f0-\u09ff]+/gu) || [];
  const stop = new Set(
    "ki kii koto kokhon kobe koi kothay kon koytay kibhabe kivabe kemne ache ase aseche ami amar amader apni apnar ekta aj aij kal hobe hobi hoibo ekhon chai debo pabo dibo theke keno naki ar er e ta te ei o ke na eta আজ কাল আগামীকাল আমার আমি কি কী কিভাবে কীভাবে কেন এখন হবে হইব কোথায় কবে কখন কত কোন চাই আছে এই একটা করা যাবে নাকি জন্য থেকে আজকে কইটা আপনার আমার আপনি আর করে না"
      .normalize("NFC")
      .split(" "),
  );
  const contributes = (w) => w.length >= 2 && !stop.has(w);
  function grams(text) {
    const x = new Map();
    for (const w of words(text)) {
      if (!contributes(w)) continue;
      const s = "^" + w + "$";
      for (const n of [3, 4])
        for (let j = 0; j + n <= s.length; j++) {
          const f = s.slice(j, j + n);
          x.set(f, (x.get(f) || 0) + 1);
        }
    }
    return x;
  }
  const dot = (x, y) => {
    let v = 0;
    for (const [k, c] of x) v += c * (y.get(k) || 0);
    return v;
  };
  const zeros = (n) => new Float64Array(n);
  // Solve a symmetric positive definite system for four targets in one Cholesky factorization.
  function solve(A, B) {
    const n = A.length,
      L = A.map(() => zeros(n)),
      X = B.map((b) => Float64Array.from(b));
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= i; j++) {
        let v = A[i][j];
        for (let k = 0; k < j; k++) v -= L[i][k] * L[j][k];
        if (i === j && !(v > 0)) throw Error("Matrix is not positive definite");
        L[i][j] = i === j ? Math.sqrt(v) : v / L[j][j];
      }
    for (let k = 0; k < X[0].length; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < i; j++) X[i][k] -= L[i][j] * X[j][k];
        X[i][k] /= L[i][i];
      }
      for (let i = n - 1; i >= 0; i--) {
        for (let j = i + 1; j < n; j++) X[i][k] -= L[j][i] * X[j][k];
        X[i][k] /= L[i][i];
      }
    }
    return X;
  }
  function fit(pairs = seed, mu = 2, lambda = 0.45) {
    if (
      !Number.isFinite(mu) ||
      mu < 0 ||
      !(lambda > 0) ||
      !Number.isFinite(lambda) ||
      !pairs.length
    )
      throw Error("Invalid fit");
    const data = pairs.flatMap(({ topic, text, roman }) =>
      [text, roman].map((t) => ({ text: t, topic })),
    );
    const df = new Map();
    for (const r of data) for (const f of grams(r.text).keys()) df.set(f, 1 + (df.get(f) || 0));
    function vector(text) {
      const x = grams(text);
      for (const [k, c] of x)
        x.set(k, (1 + Math.log(c)) * (1 + Math.log((1 + data.length) / (1 + (df.get(k) || 0)))));
      const norm = Math.sqrt(dot(x, x)) || 1;
      for (const [k, v] of x) x.set(k, v / norm);
      return x;
    }
    const xs = data.map((r) => vector(r.text)),
      A = xs.map(() => zeros(data.length));
    for (let i = 0; i < xs.length; i++)
      for (let j = 0; j <= i; j++) A[i][j] = A[j][i] = dot(xs[i], xs[j]);
    // A = K + lambda (I + mu L)^-1. L is a matching of the two renderings per seed.
    for (let i = 0; i < A.length; i++) {
      A[i][i] += (lambda * (1 + mu)) / (1 + 2 * mu);
      A[i][i ^ 1] += (lambda * mu) / (1 + 2 * mu);
    }
    const alpha = solve(
      A,
      data.map((r) => labels.map((_, i) => Number(i === r.topic))),
    );
    // Collapse the fitted dual solution to sparse linear weights for quick token-deletion probes.
    const weights = new Map();
    xs.forEach((x, i) => {
      for (const [key, value] of x) {
        if (!weights.has(key)) weights.set(key, zeros(4));
        const w = weights.get(key);
        for (let c = 0; c < 4; c++) w[c] += value * alpha[i][c];
      }
    });
    const score = (x) => {
      const y = zeros(4);
      for (const [key, value] of x) {
        const w = weights.get(key);
        if (w) for (let c = 0; c < 4; c++) y[c] += value * w[c];
      }
      return [...y];
    };
    return function evaluate(text, threshold = 0.2, explain = false) {
      if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1)
        throw Error("Invalid threshold");
      const x = vector(text),
        scores = score(x);
      const [a, b] = scores.map((s, i) => i).sort((u, v) => scores[v] - scores[u]);
      let support = 0,
        nearest = null;
      xs.forEach((z, i) => {
        const d = dot(z, x);
        if (d > support) {
          support = Math.min(1, d);
          nearest = data[i].text;
        }
      });
      const status =
        support < threshold || scores[a] <= 1e-10
          ? "reject"
          : scores[b] >= 0.86 * scores[a]
            ? "tie"
            : "answer";
      const effects = [];
      if (explain && support > 0) {
        const parts = words(text);
        for (const w of new Set(parts)) {
          const without = score(vector(parts.filter((p) => p !== w).join(" ")));
          effects.push({ word: w, delta: scores[a] - without[a] });
        }
        effects.sort((p, q) => Math.abs(q.delta) - Math.abs(p.delta));
      }
      return {
        label: status === "answer" ? a : -1,
        status,
        support,
        nearest,
        scores,
        leader: a,
        effects,
      };
    };
  }
  // Keep synthetic evaluation and user teaching completely separate.
  const reference = train(seed),
    plain = fit(seed, 0),
    paired = fit(seed);
  function baseline(text, _threshold, explain = false) {
    const { prediction: r, ...evidence } = reference.inspect(text);
    return {
      label: !r || r.uncertain ? -1 : r.ranked[0].i,
      status: !r ? "reject" : r.uncertain ? "tie" : "answer",
      // Keep the original export format. Only Inspect requests the underlying evidence.
      ...(explain ? evidence : { nearest: r?.nearest || null }),
    };
  }
  const models = { baseline, plain, paired };
  function trial(group, model, threshold = 0.2, explain = false) {
    const [target, ...samples] = group;
    return samples.map((text) => {
      const p = model(text, threshold, explain);
      return { ...p, text, correct: target === -1 ? p.status === "reject" : p.label === target };
    });
  }
  function summarize(groups) {
    const active = groups.filter((g) => g.target >= 0),
      outside = groups.filter((g) => g.target < 0);
    const columns = [0, 1, 2].map((j) => active.filter((g) => g.results[j].correct).length);
    const outcomes = active.flatMap((g) => g.results);
    const answered = outcomes.filter((o) => o.status === "answer").length;
    const hits = outcomes.filter((o) => o.correct).length;
    return {
      inScope: active.length,
      columns,
      allThree: active.filter((g) => g.results.every((r) => r.correct)).length,
      lost: active.filter((g) => g.results[0].correct && !g.results[1].correct).length,
      recovered: active.filter((g) => !g.results[0].correct && g.results[1].correct).length,
      total: outcomes.length,
      answered,
      hits,
      abstained: outcomes.length - answered,
      wrong: answered - hits,
      rejected: outside.flatMap((g) => g.results).filter((r) => r.status === "reject").length,
      unrelated: outside.length * 3,
    };
  }
  function inspect(model, groups = cases, threshold = 0.2) {
    const items = groups.map(([target, ...texts], i) => ({
      id: i + 1,
      target,
      results: trial([target, ...texts], model, threshold),
    }));
    return { summary: summarize(items), items };
  }
  // Only the duplicate screen ignores uniform repetition. Training keeps the raw counts.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function signature(counts) {
    if (!counts.size) return "";
    const scale = [...counts.values()].reduce(gcd, 0);
    const entries = [...counts].map(([key, count]) => [key, count / scale]);
    return JSON.stringify(entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  }
  function fingerprints(text) {
    return [words(text).join(" "), signature(grams(text)), signature(features(text))];
  }
  function registry(strings) {
    const seen = [new Set(), new Set(), new Set()];
    for (const t of strings)
      fingerprints(t).forEach((k, i) => {
        if (k) seen[i].add(k);
      });
    return (t) => fingerprints(t).some((k, i) => k && seen[i].has(k));
  }
  const training = registry(seed.flatMap((s) => [s.text, s.roman]));
  const demo = registry(cases.flatMap((g) => g.slice(1)));
  function validate(group, saved = []) {
    if (!Array.isArray(group) || group.length !== 4 || ![-1, 0, 1, 2, 3].includes(group[0]))
      return "topic";
    const xs = group.slice(1);
    if (
      xs.some(
        (t, i) =>
          typeof t !== "string" ||
          !t.trim() ||
          t.length > 220 ||
          (i === 2 && /[\u0980-\u09ff]/u.test(t)) ||
          !words(t).some((w) => contributes(w) && (i === 2 ? /[a-z]/ : /[অ-হ]/u).test(w)),
      )
    )
      return "input";
    if (words(xs[0]).join(" ") === words(xs[1]).join(" ")) return "same";
    if (xs.some(training)) return "seed";
    if (xs.some(demo)) return "demo";
    if (xs.some(registry(saved.flatMap((g) => g.slice(1))))) return "repeat";
    return null;
  }
  function report(groups = cases, threshold = 0.2) {
    const frozen = groups === cases;
    if (!frozen) {
      if (!Array.isArray(groups) || !groups.length || groups.length > 100)
        throw Error("Invalid size");
      groups.forEach((g, i) => {
        const error = validate(g, groups.slice(0, i));
        if (error) throw Error(`Field note ${i + 1} failed validation (${error})`);
      });
    }
    return {
      version: "bangla-voice-lab-rewrite-v1",
      source: frozen ? "synthetic-development" : "local-unverified",
      settings: { threshold, lambda: 0.45, mu: 2, baselineThreshold: 0.2, ratio: 0.86 },
      labels,
      groups,
      runs: Object.fromEntries(
        Object.entries(models).map(([id, model]) => [id, inspect(model, groups, threshold)]),
      ),
    };
  }
  return {
    seed,
    cases,
    labels,
    models,
    trial,
    summarize,
    inspect,
    report,
    grams,
    fit,
    solve,
    validate,
    training,
    registry,
  };
})(
  typeof module !== "undefined" ? require("./model.js") : { rows, topics, train, features },
  typeof module !== "undefined" ? require("./corpus.js") : BanglaCorpus,
);
if (typeof module !== "undefined") module.exports = RewriteLab;
