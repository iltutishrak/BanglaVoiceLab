// Run the same evaluation as the browser. Imported reports are rescored from their inputs.
const fs = require("node:fs");
const crypto = require("node:crypto");
const { report, seed, cases } = require("./engine.js");
const digest = (x) => crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
const args = process.argv.slice(2);
const input = args[0] === "--notes" ? JSON.parse(fs.readFileSync(args[1], "utf8")) : null;
if (
  input &&
  (input.source !== "local-unverified" ||
    input.version !== "banglaai-rewrite-v1" ||
    !Array.isArray(input.groups))
)
  throw Error("Expected a field notes export");
const index = args.indexOf("--threshold");
const cut = index >= 0 ? Number(args[index + 1]) : (input?.settings.threshold ?? 0.2);
if (!Number.isFinite(cut) || cut < 0.05 || cut > 0.6)
  throw Error("Cutoff must be between .05 and .60");
const run = report(input ? input.groups : cases, cut);
const summary = Object.entries(run.runs).map(([name, { summary: s }]) => ({
  name,
  written: s.columns[0],
  spoken: s.columns[1],
  latin: s.columns[2],
  allThree: s.allThree,
  inScope: s.inScope,
  abstain: s.abstained,
  wrong: s.wrong,
  reject: s.rejected,
  unrelated: s.unrelated,
}));
if (args.includes("--json")) process.stdout.write(JSON.stringify(run, null, 2) + "\n");
else {
  console.log("Source", run.source, "• Ridge cutoff", cut, "• Fixed original cutoff 0.20");
  console.log("Training corpus SHA-256", digest(seed));
  console.log("Probe set SHA-256", digest(run.groups));
  console.table(summary);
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
