// Paired leave-one-out. Neither script of the held-out meaning contributes to its own IDF or fit.
const assert = require("node:assert/strict");
const { fit, seed, registry } = require("./engine.js");
const { train } = require("./model.js");
const folds = seed.map(({ topic, text, roman }, index) => {
  const rest = seed.filter((_, j) => index !== j);
  const collides = registry(rest.flatMap((row) => [row.text, row.roman]));
  assert.ok(!collides(text) && !collides(roman), "Overlapping features in fold " + index);
  const base = train(rest)(text);
  const original = !base
    ? "reject"
    : base.uncertain
      ? "tie"
      : base.ranked[0].i === topic
        ? "correct"
        : "wrong";
  function run(mu) {
    const m = fit(rest, mu);
    return [text, roman].map((t) => {
      const p = m(t);
      return p.label === topic ? "correct" : p.status === "answer" ? "wrong" : p.status;
    });
  }
  return { index, topic, original, plain: run(0), paired: run(2) };
});
const count = (arr, value) => arr.filter((x) => x === value).length;
const summary = (arr) =>
  Object.fromEntries(["correct", "wrong", "reject", "tie"].map((k) => [k, count(arr, k)]));
const scores = { original: summary(folds.map((f) => f.original)) };
for (const id of ["plain", "paired"]) {
  scores[id] = {
    bangla: summary(folds.map((g) => g[id][0])),
    banglish: summary(folds.map((g) => g[id][1])),
    both: folds.filter((f) => f[id].every((r) => r === "correct")).length,
  };
}
if (process.argv.includes("--json")) console.log(JSON.stringify({ scores, folds }, null, 2));
else
  console.log(
    "64 paired folds. Original evaluated on Bengali script only.",
    JSON.stringify(scores, null, 2),
  );
