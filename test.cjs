const assert = require("node:assert/strict");
const { train, rows } = require("./model.js");
const classify = train(rows);
const cases = [
  "বাসের ভাড়া কত টাকা",
  "কলেজে ভর্তি হতে চাই",
  "ধানের ক্ষেতে পোকা",
  "আমার অর্ডার কবে আসবে",
];
cases.forEach((text, i) => {
  assert.ok(!rows.some((r) => r.text === text));
  assert.equal(classify(text).ranked[0].i, i, text);
});
for (const message of ["", "123", "hello", "কী খবর"]) assert.equal(classify(message), null);
const extra = "রঙিন পাঞ্জাবি আর শাড়ি";
assert.equal(train([...rows, { topic: 3, text: extra }])(extra).ranked[0].i, 3);

const { keyOf, contentWords } = require("./model.js");
for (const text of [
  "আমার নাম",
  "আমার",
  "আজকে আমার খেলা আছে",
  "কখন হবে",
  "১৯৫৩",
  "আমি কী করব",
  "...",
  "কত",
])
  assert.equal(classify(text), null, text);
assert.equal(classify("আমি স্কুলে যাব").uncertain, true);
assert.equal(keyOf("ট্রেন কবে?"), keyOf("  ট্রেন  কবে।"));
assert.equal(keyOf("কোথায়"), keyOf("কোথায়".normalize("NFD")));
assert.equal(contentWords("১২৩ ৪৫৬").length, 0);
assert.equal(rows.length, 64);
assert.equal(new Set(rows.map((r) => keyOf(r.text))).size, rows.length);
for (const { text, topic } of rows) {
  const result = classify(text);
  assert.equal(result.knownTopic, topic);
  assert.equal(result.ranked[0].i, topic);
  assert.equal(
    result.ranked.reduce((s, r) => s + r.percent, 0),
    100,
  );
}
console.log(
  "Passed: topic examples, weak matches, ambiguity, normalization, retraining, and all 64 training rows.",
);

const lab = require("./engine.js");
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, [a, b].join(" != "));
// Inspect distinguishes weak evidence from none, even with the ridge slider lowered.
const [written, spoken, latin] = lab.trial(lab.cases[0], lab.models.baseline, 0.1, true);
assert.equal(spoken.status, "reject");
assert.equal(spoken.nearest, "ঢাকা থেকে ট্রেন কখন ছাড়বে");
near(spoken.support, 0.1713074035063734);
assert.equal(spoken.cutoff, 0.2);
assert.equal(latin.nearest, null);
assert.equal(latin.support, 0);
assert.equal(written.status, "answer");
assert.ok(written.support >= written.cutoff);
// The highest single similarity can differ from the topic vote's leading example.
const ferry = lab.models.baseline(lab.cases[2][1], 0.2, true);
assert.equal(ferry.status, "tie");
assert.equal(ferry.nearest, "হোমওয়ার্ক শেষ করেছি");
for (const g of lab.cases) {
  const plain = lab.trial(g, lab.models.baseline);
  const detailed = lab.trial(g, lab.models.baseline, 0.6, true);
  const decisions = ({ label, status, correct }) => [label, status, correct];
  assert.deepEqual(detailed.map(decisions), plain.map(decisions));
}
const clone = rows.map((r) => ({ ...r })),
  snapshot = train(clone);
clone[0].topic = 2;
clone.push({ topic: 3, text: "আজকের বাজার" });
assert.deepEqual(snapshot(rows[0].text), classify(rows[0].text));
const solve = lab.solve(
  [
    [4, 1],
    [1, 3],
  ],
  [
    [1, 0],
    [2, 1],
  ],
);
near(solve[0][0], 1 / 11);
near(solve[1][0], 7 / 11);
near(solve[1][1], 4 / 11);
assert.throws(() => lab.solve([[0]], [[0]]));
assert.throws(() => lab.fit(lab.seed, -1));
assert.equal(lab.seed.length, 64);
assert.equal(new Set(lab.seed.map((s) => s.roman)).size, 64);
assert.ok(lab.seed.every((s) => s.roman && lab.grams(s.roman).size));
for (const g of lab.cases)
  for (const t of g.slice(1)) assert.equal(lab.training(t), false, "leaked " + t);
assert.equal(lab.cases.length, 30);
for (const topic of [-1, 0, 1, 2, 3])
  assert.equal(lab.cases.filter((g) => g[0] === topic).length, 6);
for (const fn of [lab.models.paired, lab.models.plain]) {
  assert.equal(fn("").status, "reject");
  assert.equal(fn("১২৩ 123").status, "reject");
  assert.throws(() => fn("test", NaN));
  assert.deepEqual(fn("কোথায়"), fn("কোথায়".normalize("NFD")));
  for (const row of lab.seed)
    for (const t of [row.text, row.roman]) {
      const r = fn(t);
      near(r.support, 1);
      assert.ok(r.scores.every(Number.isFinite));
    }
  const stats = [0.05, 0.2, 0.4, 0.6].map((t) => lab.inspect(fn, lab.cases, t).summary);
  stats.forEach((s, i) => {
    if (i) assert.ok(s.answered <= stats[i - 1].answered);
    assert.equal(s.hits + s.wrong + s.abstained, 72);
  });
}
const q = "train ticket kothay",
  explain = lab.models.paired(q, 0.2, true);
assert.ok(explain.effects.length > 0);
for (const { word, delta } of explain.effects) {
  near(
    delta,
    explain.scores[explain.leader] - lab.models.paired(q.replace(word, "")).scores[explain.leader],
  );
}
// Check the optimum using the primal gradient in function space on a toy example.
const toy = [
  { topic: 0, text: "বাস", roman: "bus" },
  { topic: 1, text: "স্কুল", roman: "iskul" },
];
for (const mu of [0, 2]) {
  const m = lab.fit(toy, mu, 0.45);
  // No shared fragments across these four documents. Scores on each pair must be symmetric.
  near(m("বাস").scores[0], 1 / 1.45);
  near(m("bus").scores[0], m("বাস").scores[0]);
  near(m("iskul").scores[0], 0);
}
assert.notDeepEqual(lab.models.paired("ভাড়া").scores, lab.models.plain("ভাড়া").scores);
const group = [0, "কোন ইঞ্জিনটি নষ্ট", "কোন মেশিনডা খারাপ", "kon meshinda kharap"];
assert.equal(lab.validate(group), null);
assert.equal(lab.validate(group, [group]), "repeat");
// Copying a whole message twice must not turn it into a fresh evaluation.
const twice = (text) => text + " " + text;
const bus = lab.seed[1];
const copied = [bus.topic, twice(bus.text), twice(bus.text) + " নাকি?", twice(bus.roman)];
assert.equal(lab.validate(copied), "seed");
assert.throws(() => lab.report([copied]), /Field note 1 .*seed/);
for (const { text, roman } of lab.seed) {
  assert.ok(lab.training(twice(text)));
  assert.ok(lab.training(twice(roman)));
}
assert.equal(lab.validate([...group.slice(0, 3), twice(lab.cases[0][3])]), "demo");
const repeat = [0, twice(group[1]), "মোটরটা থামলো কেন?", "motorta thamlo keno"];
assert.equal(lab.validate(repeat), null);
assert.equal(lab.validate(repeat, [group]), "repeat");
assert.throws(() => lab.report([group, repeat]), /Field note 2 .*repeat/);
// Changing the relative frequency of just one word is not uniform repetition.
const seen = lab.registry(["bus bus ticket"]);
assert.ok(seen("ticket bus bus ticket bus bus"));
assert.ok(!seen("bus ticket"));
assert.ok(!seen("bus bus ticket office"));
assert.ok(!lab.registry(["bus"])("ticket")); // Both have empty Bengali-only features.
// Ignoring আজ and aij used to leave three identical Latin-only feature maps.
const filler = [0, "আজ train e seat ase?", "train e seat ase আজ?", "aij train e seat ase?"];
assert.equal(lab.validate(filler), "input");
assert.throws(() => lab.report([filler]), /input/);
const mixed = [0, "আজ train এ আসন আছে?", "train এ সিট আছে আজ?", filler[3]];
assert.equal(lab.validate(mixed), null);
assert.equal(lab.validate([0, filler[1], mixed[2], mixed[3]]), "input");
assert.equal(lab.validate([0, mixed[1], filler[2], mixed[3]]), "input");
assert.equal(lab.validate([0, mixed[1], mixed[2], "train e সিট ase?"]), "input");
assert.equal(
  lab.validate([1, "স্কুলে ভর্তি কখন শুরু হবে?", "ক্লাস হয় কই", "class hoy koi"]),
  "seed",
);
assert.equal(lab.validate(lab.cases[0]), "demo");
assert.throws(() => lab.report([group, group]));
assert.equal(lab.report([group]).source, "local-unverified");
assert.deepEqual(lab.report(), lab.report());
const metrics = lab.report().runs;
assert.equal(metrics.baseline.summary.columns[2], 0);
assert.equal(metrics.baseline.summary.allThree, 0);
for (const { items, summary } of Object.values(metrics)) {
  assert.equal(
    summary.allThree,
    items.filter((g) => g.target >= 0 && g.results.every((r) => r.correct)).length,
  );
  assert.equal(summary.columns[0] - summary.columns[1], summary.lost - summary.recovered);
  assert.equal(summary.unrelated, 18);
}
console.log(
  "Passed: immutable fits, paired learning, split checks, abstention, masking, notes and reproducibility.",
);

// Re-run a participant export even if someone changed its stored predictions.
const record = lab.report([group], 0.3);
const restored = JSON.parse(JSON.stringify(record));
restored.runs.plain.summary.hits = 999;
assert.deepEqual(lab.report(restored.groups, restored.settings.threshold), record);
const byFamily = lab.report().runs;
for (const s of [byFamily.plain.summary, byFamily.paired.summary]) {
  assert.equal(s.total, 72);
  assert.equal(
    s.hits,
    s.columns.reduce((x, y) => x + y, 0),
  );
  assert.equal(s.hits + s.wrong, s.answered);
}
console.log("Passed: exported field-note replay and metric accounting.");

// Check the training comparison as a contributor runs it.
const { spawnSync } = require("node:child_process");
const compare = (lambda) =>
  spawnSync(process.execPath, [require.resolve("./research.cjs"), "--lambda", lambda, "--json"], {
    encoding: "utf8",
  });
const comparison = JSON.parse(compare("0.90").stdout);
assert.deepEqual(comparison.runs.paired.summary, metrics.paired.summary);
assert.deepEqual(comparison.runs.candidate.summary, lab.inspect(lab.fit(lab.seed, 2, 0.9)).summary);
assert.deepEqual(
  comparison.changes.map(({ question, form, effect }) => [question, form, effect]),
  [
    [3, "Banglish", "still missed"],
    [9, "Banglish", "lost"],
  ],
);
assert.deepEqual(JSON.parse(compare("0.45").stdout).changes, []);
assert.notEqual(compare("0").status, 0);
assert.notEqual(compare("NaN").status, 0);
console.log("Passed: refitting, same-setting repeat, decision changes and invalid penalties.");
