const $ = (s) => document.getElementById(s);
let predict = train(rows),
  bn = 0;
const tr = (e, b) => (bn ? b : e);
const examples = [
  "আগামীকাল ঢাকার ট্রেন কয়টায় ছাড়বে?",
  "স্কুলের পরীক্ষার ফলাফল কবে পাব?",
  "ধানের জমিতে কখন সেচ দিতে হবে?",
  "আমার অর্ডার কবে পৌঁছাবে?",
];
const initial = rows.length;
function analyze() {
  const value = $("msg").value.trim(),
    result = predict(value);
  $("clear").disabled = !$("msg").value;
  $("preview").textContent =
    value || tr("Write a message in the lab first.", "আগে ল্যাবে একটি বার্তা লিখুন।");
  $("chart").replaceChildren();
  $("count").textContent =
    rows.length.toLocaleString(bn ? "bn" : "en") +
    tr(" examples in this tab", "টি উদাহরণ এই ট্যাবে আছে");
  $("undo").hidden = initial === rows.length;
  $("legend").hidden = !result;
  $("correct").hidden = !value;
  Array.from($("samples").children).forEach((btn, i) =>
    btn.setAttribute("aria-pressed", String(value === examples[i])),
  );
  if (!result) {
    $("best").textContent = value
      ? tr("No close match", "যথেষ্ট মিল নেই")
      : tr("Ready to try?", "শুরু করবেন?");
    $("why").textContent = tr(
      "Type a few words in Bengali script about transport, education, agriculture or shopping.",
      "যাতায়াত, শিক্ষা, কৃষি বা কেনাকাটা নিয়ে বাংলা অক্ষরে কয়েকটি শব্দ লিখুন।",
    );
    return;
  }
  const { ranked, nearest, uncertain, knownTopic } = result;
  $("best").textContent = uncertain
    ? tr("Too close to call", "দুটি বিষয়ের মিল কাছাকাছি")
    : topics[ranked[0].i][bn];
  for (const { i, percent } of ranked) {
    const line = document.createElement("div"),
      track = document.createElement("div");
    line.className = "row";
    track.className = "track";
    line.append(
      topics[i][bn],
      Object.assign(document.createElement("span"), {
        textContent: percent.toLocaleString(bn ? "bn" : "en") + "%",
      }),
    );
    const bar = document.createElement("div");
    bar.style.width = percent + "%";
    track.append(bar);
    $("chart").append(line, track);
  }
  $("why").textContent =
    knownTopic !== undefined
      ? tr(
          "Already in the dataset. Try rephrasing it for a fresh test.",
          "এই বার্তাটি ডেটাসেটে আছে। নতুন করে পরীক্ষা করতে অন্যভাবে লিখুন।",
        )
      : tr("Similar example · ", "কাছাকাছি উদাহরণ · ") + nearest;
}
function changed() {
  $("topic").value = "";
  $("notice").textContent = "";
  analyze();
}
function update() {
  document.documentElement.lang = tr("en", "bn");
  $("locale").lang = tr("bn", "en");
  $("locale").querySelector("span").textContent = tr("বাংলা", "English");
  document.querySelectorAll("[data-b]").forEach((el) => {
    if (!el.dataset.e) el.dataset.e = el.innerHTML;
    el.innerHTML = bn ? el.dataset.b : el.dataset.e;
  });
  const selected = $("topic").value;
  $("topic").replaceChildren();
  $("samples").replaceChildren();
  $("topic").setAttribute("aria-label", tr("Training topic", "সঠিক বিষয়"));
  $("topic").add(new Option(tr("Choose a topic", "বিষয় বেছে নিন"), ""));
  topics.forEach((names, i) => {
    const btn = document.createElement("button");
    btn.textContent = names[bn];
    btn.onclick = () => {
      $("msg").value = examples[i];
      changed();
    };
    $("samples").append(btn);
    $("topic").add(new Option(names[bn], i));
  });
  $("topic").value = selected;
  $("notice").textContent = "";
  analyze();
}
$("locale").onclick = () => {
  bn = 1 - bn;
  update();
};
$("infer").onclick = () => {
  analyze();
  $("result").focus({ preventScroll: true });
  $("result").scrollIntoView({ block: "center" });
};
$("msg").oninput = changed;
$("clear").onclick = () => {
  $("msg").value = "";
  changed();
  $("msg").focus();
};
$("correct").onclick = () => {
  $("training").open = true;
  $("topic").focus({ preventScroll: true });
  $("training").scrollIntoView({ block: "center" });
};
$("undo").onclick = () => {
  if (rows.length <= initial) return;
  rows.pop();
  predict = train(rows);
  changed();
  $("notice").textContent = tr("Last addition removed.", "শেষ উদাহরণটি সরানো হয়েছে।");
};
$("teach").onclick = () => {
  const text = $("msg").value.trim().normalize("NFC");
  if (!contentWords(text).length) {
    $("notice").textContent = tr(
      "Include a topic word in Bengali script first.",
      "আগে বার্তায় বিষয়টির সঙ্গে যুক্ত একটি বাংলা শব্দ লিখুন।",
    );
    return;
  }
  if (rows.some((r) => keyOf(r.text) === keyOf(text))) {
    $("notice").textContent = tr(
      "That example is already in the dataset.",
      "এই উদাহরণটি আগেই যোগ করা হয়েছে।",
    );
    return;
  }
  if (!$("topic").value) {
    $("notice").textContent = tr(
      "Select a topic before adding this message.",
      "বার্তা যোগ করার আগে একটি বিষয় বেছে নিন।",
    );
    $("topic").focus();
    return;
  }
  rows.push({ text, topic: Number($("topic").value) });
  predict = train(rows);
  changed();
  $("notice").textContent = tr(
    "Example added. Try another sentence.",
    "উদাহরণ যোগ হয়েছে। অন্য একটি বাক্য লিখুন।",
  );
};
$("export").onclick = () => {
  const data = rows.map((r) => ({ text: r.text, topic: topics[r.topic][0] }));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = "bangla-voice-lab-dataset.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
update();
