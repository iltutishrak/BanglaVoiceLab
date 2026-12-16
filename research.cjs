// Run the same evaluation as the browser. Imported reports are rescored from their inputs.
const fs = require("node:fs");
const crypto = require("node:crypto");
const { parseArgs } = require("node:util");
const { report, seed, cases, fit, inspect } = require("./engine.js");
const digest = (x) => crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const { values: args } = parseArgs({
  options: {
    notes: { type: "string" },
    threshold: { type: "string" },
    lambda: { type: "string" },
    json: { type: "boolean" },
  },
});
const input = args.notes === undefined ? null : JSON.parse(fs.readFileSync(args.notes, "utf8"));
if (
  args.notes !== undefined &&
  (input?.source !== "local-unverified" ||
    !["bangla-voice-lab-rewrite-v1", "banglaai-rewrite-v1"].includes(input.version) ||
    !Array.isArray(input.groups))
)
  throw Error("Expected a field notes export");
const cut =
  args.threshold === undefined ? (input?.settings?.threshold ?? 0.2) : Number(args.threshold);
if (!Number.isFinite(cut) || cut < 0.05 || cut > 0.6)
  throw Error("Cutoff must be between .05 and .60");
const run = report(input ? input.groups : cases, cut);
if (args.lambda !== undefined) {
  const lambda = Number(args.lambda);
  if (!Number.isFinite(lambda) || lambda <= 0) throw Error("--lambda must be a positive number");
  const candidate = fit(seed, run.settings.mu, lambda);
  run.settings.candidateLambda = lambda;
  run.runs.candidate = inspect(candidate, run.groups, cut);
  const name = (r) => (r.status === "answer" ? run.labels[r.label] : r.status);
  run.changes = run.runs.paired.items.flatMap(({ id, target, results }, i) =>
    results.flatMap((before, j) => {
      const after = run.runs.candidate.items[i].results[j];
      if (name(before) === name(after)) return [];
      return [
        {
          question: id,
          form: ["Written", "Spoken", "Banglish"][j],
          expected: run.labels[target] ?? "reject",
          before: name(before),
          after: name(after),
          effect: before.correct ? "lost" : after.correct ? "gained" : "still missed",
        },
      ];
    }),
  );
}
const summary = Object.entries(run.runs).map(([name, { summary: s }]) => ({
  name,
  written: s.columns[0],
  spoken: s.columns[1],
  latin: s.columns[2],
  allThree: s.allThree,
  inScope: s.inScope,
  correct: s.hits,
  abstain: s.abstained,
  wrong: s.wrong,
  reject: s.rejected,
  unrelated: s.unrelated,
}));
if (args.json) process.stdout.write(JSON.stringify(run, null, 2) + "\n");
else {
  console.log("Source", run.source, "• Ridge cutoff", cut, "• Fixed original cutoff 0.20");
  console.log("Training corpus SHA-256", digest(seed));
  console.log("Probe set SHA-256", digest(run.groups));
  console.table(summary);
  if (run.changes) {
    console.log(
      "Paired ridge: default λ",
      run.settings.lambda,
      "→ candidate λ",
      run.settings.candidateLambda,
    );
    if (run.changes.length) console.table(run.changes);
    else console.log("No decisions changed.");
    console.log(
      "A tie is a close call. An unrelated message must be rejected to count as correct.",
    );
  } else {
    const a = run.runs.plain.items,
      b = run.runs.paired.items;
    const counts = { gain: 0, loss: 0, stableCorrect: 0, stableMiss: 0 };
    a.forEach((g, i) => {
      if (g.target < 0) return;
      const x = g.results.every((r) => r.correct),
        y = b[i].results.every((r) => r.correct);
      counts[x ? (y ? "stableCorrect" : "loss") : y ? "gain" : "stableMiss"]++;
    });
    console.log("Ridge to paired ridge by whole question", counts);
    console.log("Close calls count as misses. Negative controls require an explicit rejection.");
  }
}
