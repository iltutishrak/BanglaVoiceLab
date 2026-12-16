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
