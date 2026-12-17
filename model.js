// Small, locally trained Bengali topic classifier. Each group contains original examples.
const topics = [
  [
    "Transport",
    "যাতায়াত",
    "ঢাকা থেকে ট্রেন কখন ছাড়বে|বাসের টিকিট কোথায় পাব|রেলগাড়ি কয়টায় আসবে|আজ বাস চলবে কি|ট্রেনের সময়সূচি জানতে চাই|চট্টগ্রাম যাওয়ার ভাড়া কত|রিকশা নিয়ে স্টেশনে যাব|আগামীকাল ফেরি কখন ছাড়বে|মেট্রোরেল কোথায় থামে|লঞ্চের টিকিট কিনতে চাই|বাসে করে স্কুলে যাব|কোন বাসে বাজারে যাওয়া যায়|বাসস্ট্যান্ড কত দূরে|বিমানবন্দর থেকে ট্যাক্সি লাগবে|নৌকা ভাড়া করব|সিএনজি স্ট্যান্ড কোথায় পাব",
  ],
  [
    "Education",
    "শিক্ষা",
    "স্কুলে ভর্তি কখন শুরু হবে|পরীক্ষার ফলাফল কবে দেবে|গণিতের বই কোথায় পাব|বিশ্ববিদ্যালয়ের ভর্তি পরীক্ষা|আগামীকাল ক্লাস কয়টায়|বৃত্তির জন্য আবেদন করব|বাংলা পড়া শিখতে চাই|শিক্ষকের কাছে অঙ্ক শিখি|কলেজে পড়াশোনা করছি|আজ স্কুল বন্ধ আছে কি|অনলাইনে ক্লাস করা যায়|বিজ্ঞান পরীক্ষার রুটিন চাই|কলেজের রেজাল্ট দেখব কীভাবে|স্যার আজ পড়াবেন কি|হোমওয়ার্ক শেষ করেছি|লাইব্রেরির বই জমা দেব",
  ],
  [
    "Agriculture",
    "কৃষি",
    "ধানের জমিতে সার দিতে হবে|বীজ বপনের সময় কখন|গাছের পাতায় পোকা ধরেছে|ধান চাষ করতে চাই|ফসল কাটার সময় হয়েছে|কীভাবে সবজি চাষ করব|টমেটো গাছের যত্ন নেব কীভাবে|জমিতে সেচ দিতে হবে|শীতকালীন ফসলের বীজ|ধানের চারা কখন লাগাব|মাটিতে জৈব সার প্রয়োগ|পাট চাষে কতটুকু পানি লাগবে|চারার শিকড় পচে গেছে|ক্ষেতে কীটনাশক লাগবে কি|ধান মাড়াই করার উপায়|গাছের ডাল কেটে দিতে হবে",
  ],
  [
    "Shopping",
    "কেনাকাটা",
    "অর্ডার কখন পৌঁছাবে|এই জামার দাম কত|পণ্য ফেরত দিতে চাই|অনলাইনে কেনাকাটা করব|দোকান কখন খুলবে|আজ বাজারে চালের দাম কত|ডেলিভারি চার্জ কত|অর্ডার বাতিল করব কীভাবে|জুতার ওপর ছাড় আছে কি|পণ্যটি কিনতে চাই|আমার পার্সেল কোথায়|টাকা ফেরত পাব কবে|বাজারদর জানতে চাই|প্রতি কেজি চালের মূল্য কত|অনলাইনে কেনা জিনিস বদল করব|কুপন দিয়ে ছাড় পাব কি",
  ],
];
const rows = topics.flatMap(([label, , lines], i) =>
  lines.split("|").map((text) => ({ text, topic: i })),
);
const tokens = (text) => text.normalize("NFC").match(/[\u0980-\u09ff]+/gu) || [];
// These common question words carry little information about a topic.
// Bengali digits, punctuation and zero-width joiners do not identify a topic.
const common = new Set(
  "আমি আমার আমাদের আপনি আপনার এই ওই সেই কী কি কেমন আর কত কতটুকু আজ আজকে আগামীকাল কাল কালকে এখন কোন কেউ কবে কখন করব করা করতে কীভাবে কিভাবে কেন কোথায় আসবে কখনো কয়টায় আছে হবে হয়েছে চাই পাব জানতে পারে যায় নাকি জন্য থেকে হবে শুরু দেব দেবে লাগবে"
    .normalize("NFC")
    .split(" "),
);
const contentWords = (text) =>
  tokens(text.replace(/[\u200c\u200d]/g, "").replace(/[০-৯]/g, " ")).filter(
    (w) => !common.has(w) && /[অ-হড়ঢ়য়]/u.test(w),
  );
const keyOf = (text) => tokens(text.replace(/[\u200c\u200d]/g, "")).join(" ");
function features(text) {
  const counts = new Map();
  for (const word of contentWords(text)) {
    const padded = "^" + word + "$";
    for (const n of [3, 4])
      for (let j = 0; j <= padded.length - n; j++) {
        const f = padded.slice(j, j + n);
        counts.set(f, 1 + (counts.get(f) || 0));
      }
  }
  return counts;
}
function train(input) {
  const data = input.map(({ text, topic }) => ({ text, topic }));
  const df = new Map();
  for (const row of data)
    for (const f of features(row.text).keys()) df.set(f, (df.get(f) || 0) + 1);
  function vector(text) {
    const v = features(text);
    let sum = 0;
    for (const [key, count] of v) {
      const weight = (1 + Math.log(count)) * Math.log((data.length + 1) / ((df.get(key) || 0) + 1));
      v.set(key, weight);
      sum += weight ** 2;
    }
    for (const [key, w] of v) v.set(key, w / (Math.sqrt(sum) || 1));
    return v;
  }
  const vectors = data.map((r) => vector(r.text));
  const exact = new Map(data.map((r) => [keyOf(r.text), r.topic]));
  const cutoff = 0.2;
  function inspect(text) {
    const q = vector(text);
    if (!q.size) return { prediction: null, nearest: null, support: 0, cutoff };
    const matches = data
      .map((row, i) => {
        let score = 0;
        for (const [f, w] of q) score += w * (vectors[i].get(f) || 0);
        return { ...row, score };
      })
      .sort((a, b) => b.score - a.score);
    // Keep the closest individual example even if the vote is skipped or favors another topic.
    const support = Math.min(1, matches[0]?.score ?? 0);
    return {
      prediction: support < cutoff ? null : vote(text, matches),
      nearest: support > 0 ? matches[0].text : null,
      support,
      cutoff,
    };
  }
  function vote(text, matches) {
    const ranked = topics
      .map((_, i) => ({
        i,
        score: matches
          .filter((r) => r.topic === i)
          .slice(0, 3)
          .reduce((s, r) => s + r.score, 0),
      }))
      .sort((a, b) => b.score - a.score);
    const total = ranked.reduce((s, r) => s + r.score, 0);
    // Use largest remainders so the displayed shares sum to 100.
    const bars = ranked.map((r) => ({
      ...r,
      share: (100 * r.score) / total,
      percent: Math.floor((100 * r.score) / total),
    }));
    const remainder = 100 - bars.reduce((s, r) => s + r.percent, 0);
    [...bars]
      .sort((a, b) => b.share - b.percent - (a.share - a.percent))
      .slice(0, remainder)
      .forEach((r) => r.percent++);
    const knownTopic = exact.get(keyOf(text));
    const uncertain = ranked[1].score >= ranked[0].score * 0.86;
    return {
      ranked: bars,
      uncertain,
      knownTopic,
      nearest: matches.find((m) => m.topic === ranked[0].i).text,
    };
  }
  const predict = (text) => inspect(text).prediction;
  predict.inspect = inspect;
  return predict;
}
if (typeof module !== "undefined")
  module.exports = { train, rows, topics, contentWords, keyOf, features };
