const { train, rows, topics, keyOf } = require("./model.js");
const assert = require("node:assert/strict");
// Known regression examples. These were visible during development.
const groups = {
  Transport: [
    "সিলেটগামী ট্রেনের টিকিট আছে কি",
    "শেষ বাস কখন ছাড়বে",
    "বিমানবন্দরে কোন পথে যাব",
    "নৌকায় নদী পার হতে কত লাগে",
    "ঢাকার গাড়ি কটা বাজে ছাড়ে",
    "পরের স্টেশন কোনটা",
  ],
  Education: [
    "ভর্তি পরীক্ষার তারিখ জানতে চাই",
    "স্কুলে ক্লাস শুরু হবে কবে",
    "বৃত্তি পেতে কী লাগবে",
    "আগামীকাল অঙ্কের পরীক্ষা আছে",
    "কালকে পড়া ধরবে কে",
    "রেজাল্ট দিছে নাকি",
  ],
  Agriculture: [
    "ধানের বীজ কীভাবে রাখব",
    "টমেটো গাছে পোকা লেগেছে",
    "ফসল কাটতে আর কতদিন",
    "আলুর ক্ষেতে পানি দেব কখন",
    "জমিতে কী সার দেব",
    "লাউয়ের লতা শুকিয়ে যাচ্ছে কেন",
  ],
  Shopping: [
    "আমার পণ্য কবে পৌঁছাবে",
    "এই জুতার দাম কত",
    "অনলাইন অর্ডার ফেরত দেব কীভাবে",
    "দোকানে আজ ছাড় চলছে কি",
    "জামাটা বদলাতে চাই",
    "দুই কেজি পেঁয়াজ কত রাখবেন",
  ],
  "No match": [
    "আজকে বৃষ্টি হবে কি",
    "গানটা কে গেয়েছে",
    "কালকে খেলা কখন শুরু হবে",
    "আপনার নাম কী",
    "ছবিটা দারুণ হয়েছে",
    "শুভ সকাল কেমন আছেন",
  ],
};
const predict = train(rows);
const seen = new Set(rows.map((r) => keyOf(r.text)));
const cases = [];
for (const [expected, messages] of Object.entries(groups)) {
  for (const text of messages) {
    assert(!seen.has(keyOf(text)), "Duplicate or training overlap: " + text);
    seen.add(keyOf(text));
    const result = predict(text);
    const actual = !result
      ? "No match"
      : result.uncertain
        ? "Close call"
        : topics[result.ranked[0].i][0];
    cases.push({ text, expected, actual, pass: actual === expected });
  }
}
console.table(cases.filter((r) => !r.pass));
for (const [label, batch] of [
  ["In scope", cases.filter((c) => c.expected !== "No match")],
  ["Unrelated", cases.filter((c) => c.expected === "No match")],
]) {
  console.log(label, batch.filter((c) => c.pass).length, "/", batch.length);
}
console.log("Known prompts only. Use unseen examples for an independent evaluation.");
