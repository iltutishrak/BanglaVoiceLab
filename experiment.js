// All participant-entered strings are rendered with textContent. Exports are explicit and local.
(() => {
  const lab = RewriteLab;
  const ids = ["baseline", "plain", "paired"],
    views = ["written", "spoken", "latin"];
  let custom = false,
    slot = 0,
    selected = "paired",
    cutoff = 0.2,
    focus = 1,
    last = null;
  let mapModel = "paired";
  const notes = [],
    draft = ["", "", ""];
  let draftTopic = "";
  const make = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  };
  const num = (n, d = 0) =>
    n.toLocaleString(bn ? "bn" : "en", { minimumFractionDigits: d, maximumFractionDigits: d });
  const ratio = (x, n) => num(x) + " / " + num(n);
  const topic = (t) => (t === -1 ? tr("Outside the four topics", "অন্য বিষয়") : topics[t][bn]);
  const models = () => tr(["Original", "Ridge", "Paired ridge"], ["মূল মডেল", "রিজ", "জোড়া রিজ"]);
  const forms = () =>
    tr(["Written Bangla", "Conversational Bangla", "Banglish"], ["প্রমিত বাংলা", "কথ্য বাংলা", "বাংলিশ"]);
  const msg = (r) =>
    r.status === "reject"
      ? tr("No match", "মিল নেই")
      : r.status === "tie"
        ? tr("Close call", "কাছাকাছি")
        : topic(r.label);
  const errors = {
    topic: ["Choose an expected topic.", "সঠিক বিষয় বেছে নিন।"],
    input: [
      "Include a topic word in each field. Use Bangla script in the first two (e.g. ট্রেন) and Latin letters for Banglish (e.g. train). The model skips words like আজ.",
      "প্রতি ঘরে বিষয়ের একটি শব্দ লিখুন। প্রথম দুই ঘরে বাংলা হরফে (যেমন ট্রেন) আর বাংলিশে লাতিন হরফে (যেমন train) লিখুন। মডেল ‘আজ’ এর মতো শব্দ বাদ দেয়।",
    ],
    same: [
      "Rephrase the second sentence in everyday Bangla.",
      "দ্বিতীয় বাক্যটি কথ্য বাংলায় অন্যভাবে লিখুন।",
    ],
    seed: [
      "A version overlaps a training example. Try a new idea.",
      "প্রশিক্ষণের উদাহরণের সঙ্গে মিল আছে। নতুন কিছু লিখুন।",
    ],
    demo: [
      "That overlaps a built-in example. Use an original question.",
      "নমুনার সঙ্গে মিল আছে। নিজের প্রশ্ন লিখুন।",
    ],
    repeat: ["A version is already in your field notes.", "একটি বাক্য আগেই খাতায় আছে।"],
    full: [
      "Export your 100 tests before starting a new session.",
      "নতুন করে শুরুর আগে ১০০টি পরীক্ষা ডাউনলোড করুন।",
    ],
  };
  function optionList(el, values, index) {
    el.replaceChildren(...values.map(([key, title]) => new Option(title, key)));
    el.value = String(index);
  }
  function download(data, name) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = make("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  function mark(r) {
    const ok = r.correct,
      skip = r.status !== "answer";
    return make(
      "span",
      "outcome " + (ok ? "hit" : skip ? "skip" : "miss"),
      (ok ? "✓ " : skip ? "– " : "× ") + msg(r),
    );
  }
  let inspecting = false;
  function navigate() {
    const hash = location.hash.slice(1),
      section = hash === "fellowship" ? "contribute" : ["benchmark", "lab", "contribute"].includes(hash) ? hash : "rewrite";
    for (const id of ["rewrite", "intro", "benchmark", "lab", "tasks", "contribute"]) {
      const destination = id === "intro" ? "rewrite" : id === "tasks" ? "contribute" : id;
      $(id).hidden = destination !== section;
    }
    for (const link of document.querySelectorAll("nav a")) {
      if (link.hash === "#" + section)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    $("guide").open = false;
    if (hash === "demo" || hash === "research") {
      $(hash).focus({ preventScroll: true });
      $(hash).scrollIntoView({ block: "start" });
      return;
    }
    if (hash && !$("caseChoice").matches(":focus")) $("content").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  document.querySelector(".skiplink").onclick = (event) => {
    event.preventDefault();
    $("content").focus();
    $("content").scrollIntoView();
  };
  document.addEventListener("click", (event) => {
    if (!$("guide").contains(event.target) || event.target.closest("#tabGuide a")) {
      $("guide").open = false;
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("guide").open) {
      $("guide").open = false;
      $("guide").querySelector("summary").focus();
    }
  });
  $("guide").addEventListener("focusout", (event) => {
    if (event.relatedTarget && !$("guide").contains(event.relatedTarget)) $("guide").open = false;
  });
  window.addEventListener("hashchange", navigate);
  navigate();
  function configure() {
    document.querySelector(".brand").setAttribute("aria-label", tr("Bangla Voice Lab home","বাংলা ভয়েস ল্যাবের মূল পাতা"));
    inspecting = false;
    $("insight").hidden = true;
    $("notebook").hidden = !custom;
    $("targetRow").hidden = !custom;
    $("caseChoice").setAttribute("aria-label", tr("Sample", "নমুনা"));
    $("prev").setAttribute("aria-label", tr("Previous sample", "আগের নমুনা"));
    $("next").setAttribute("aria-label", tr("Next sample", "পরের নমুনা"));
    $("pickText").textContent =
      topic(lab.cases[slot][0]) + "  ·  " + ratio(slot + 1, lab.cases.length);
    $("prev").onclick = () => {
      slot = (slot + lab.cases.length - 1) % lab.cases.length;
      configure();
    };
    $("next").onclick = () => {
      slot = (slot + 1) % lab.cases.length;
      configure();
    };
    $("modes").replaceChildren(
      ...tr(["Examples", "Write your own"], ["নমুনা", "নিজে লিখুন"]).map((label, i) => {
        const btn = make("button", "", label);
        btn.type = "button";
        btn.setAttribute("aria-pressed", String(custom === !!i));
        btn.onclick = () => {
          custom = !!i;
          focus = 0;
          $("feedback").textContent = "";
          configure();
          $("modes").children[i].focus({ preventScroll: true });
        };
        return btn;
      }),
    );
    $("caseChoice").closest(".picker").hidden = custom;
    optionList(
      $("caseChoice"),
      lab.cases.map(([t, q], i) => [i, num(i + 1) + " · " + topic(t) + " · " + q]),
      slot,
    );
    optionList(
      $("target"),
      [["", tr("Select a topic", "বিষয় বাছুন")], ...[0, 1, 2, 3, -1].map((i) => [i, topic(i)])],
      custom ? draftTopic : lab.cases[slot][0],
    );
    $("target").disabled = !custom;
    optionList(
      $("which"),
      ids.map((id, i) => [id, models()[i]]),
      selected,
    );
    $("run").hidden = !custom;
    $("three").replaceChildren(
      ...views.map((id, i) => {
        const cell = make("div", "version"),
          label = make("label", "versionTitle", forms()[i]);
        label.htmlFor = id;
        const icon = make("span", "formIcon");
        icon.setAttribute("aria-hidden", "true");
        const paths = [
          '<path d="M12 6C8 3 5 4 2 5v14c4-2 7-1 10 1 3-2 6-3 10-1V5c-3-1-6-2-10 1v14"/>',
          '<path d="M20 16c4-6 0-13-8-13-6 0-10 4-10 9 0 2 1 4 3 6l-1 4 6-2c5 1 8-1 10-4Z"/><path d="M8 10h8m-8 4h5"/>',
          '<rect x="1.5" y="5" width="21" height="14" rx="3"/><path d="M6 9h.4m3.2 0h.4m3.2 0h.4m3.2 0h.4M6 12h.4m3.2 0h.4m3.2 0h.4m3.2 0h.4M8 15h8"/>',
        ];
        icon.innerHTML =
          '<svg viewBox="0 0 24 24" stroke-width="1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
          paths[i] +
          "</svg>";
        label.prepend(icon);
        const field = make("textarea");
        field.id = id;
        field.lang = i === 2 ? "bn-Latn" : "bn";
        field.rows = 3;
        field.maxLength = 220;
        field.spellcheck = false;
        field.placeholder = tr(
          ["Write a question…", "How would you say it?", "Type it in Latin letters…"],
          ["একটি প্রশ্ন লিখুন…", "আপনি কীভাবে বলেন?", "ইংরেজি হরফে লিখুন…"],
        )[i];
        field.readOnly = !custom;
        field.value = custom ? draft[i] : lab.cases[slot][i + 1];
        field.oninput = () => {
          draft[i] = field.value;
          invalidate();
        };
        const output = make("div", "readout");
        output.id = "label-" + id;
        cell.append(label, field, output);
        return cell;
      }),
    );
    if (!custom || (draftTopic !== "" && draft.every((t) => t.trim()))) compare();
    else invalidate();
    renderBook();
  }
  function invalidate() {
    last = null;
    $("reading").hidden = true;
    $("saveCase").disabled = true;
    $("feedback").textContent = "";
    inspecting = false;
    $("insight").hidden = true;
    $("insight").replaceChildren();
    $("verdict").textContent = tr(
      "Set the expected topic before comparing. Keep the meaning the same.",
      "তুলনার আগে সঠিক বিষয় বাছুন। তিনটি বাক্যের অর্থ একই রাখুন।",
    );
    views.forEach((id) => $("label-" + id).replaceChildren());
  }
  function group() {
    return custom
      ? [draftTopic === "" ? null : Number(draftTopic), ...draft.map((t) => t.trim())]
      : lab.cases[slot];
  }
  function compare() {
    const g = group(),
      issue = custom ? lab.validate(g, notes) : null;
    if (["input", "same", "topic"].includes(issue)) {
      invalidate();
      $("verdict").textContent = errors[issue][bn];
      return;
    }
    last = lab.trial(g, lab.models[selected], cutoff, true);
    // Keep the explanation tied to the active model and decision rule.
    const reading = $("reading");
    reading.hidden = custom || slot !== 0;
    if (!reading.hidden) {
      const middle = last[1];
      const same = last.every((r) => r.correct);
      const intro = tr("Each question asks if the early train has seats available. ", "তিনটি প্রশ্নেই জানতে চাওয়া হয়েছে ভোরের ট্রেনে আসন খালি আছে কি না। ");
      const why = selected === "baseline"
        ? tr("The original model finds a close match only for written Bangla. Its training examples use Bengali script only.", "মূল মডেল এখানে শুধু প্রমিত রূপটি চিনেছে। এর প্রশিক্ষণে বাংলিশ উদাহরণ নেই।")
        : same
          ? tr("All three match closely enough for the model to label them Transport.", "তিনটি রূপেই মিল এখন যথেষ্ট। তিনটিতেই বিষয় ঠিক এসেছে।")
          : tr("The model skips the conversational version because its closest match scores ", "কথ্য রূপটির সঙ্গে সবচেয়ে কাছের উদাহরণের মিল ") + num(middle.support, 3) +
            tr(", below the ", "। এটি ") + num(cutoff, 2) +
            tr(" cutoff.", " সীমার নিচে। অর্থ এক হলেও মডেল তাই এই রূপটির বিষয় বেছে নেয় না।");
      reading.textContent = intro + why;
    }
    const successes = last.filter((r) => r.correct).length;
    // Keep predictions inspectable, but exclude overlaps from scores and field notes.
    $("verdict").textContent = issue
      ? tr("Preview only · ", "শুধু দেখার জন্য · ") + errors[issue][bn]
      : tr("Expected ", "সঠিক বিষয় ") +
        topic(g[0]) +
        "  ·  " +
        ratio(successes, 3) +
        tr(" correct", " সঠিক");
    $("saveCase").disabled = !custom || !!issue;
    if (custom) $("feedback").textContent = "";
    last.forEach((r, i) => {
      const line = $("label-" + views[i]),
        btn = make("button", "inspect", tr("Inspect", "বিশ্লেষণ"));
      btn.type = "button";
      btn.setAttribute("aria-label", tr("Inspect ", "বিশ্লেষণ · ") + forms()[i]);
      btn.onclick = () => {
        inspecting = focus === i ? !inspecting : true;
        focus = i;
        showEvidence();
        if (inspecting && matchMedia("(max-width:740px)").matches)
          $("insight").scrollIntoView({ block: "nearest" });
      };
      line.replaceChildren(mark(r), btn);
    });
    showEvidence();
  }
  function showEvidence() {
    views.forEach((id, i) =>
      $("label-" + id).lastChild.setAttribute("aria-pressed", String(inspecting && focus === i)),
    );
    $("insight").hidden = !inspecting;
    if (!inspecting) return;
    const r = last[focus],
      left = make("div"),
      right = make("div"),
      p = make("p", "neighbor", r.nearest || tr("No shared features", "কোনো মিল নেই"));
    left.append(make("h3", "", forms()[focus] + tr(" · nearest example", " · কাছের উদাহরণ")), p);
    left.append(
      make(
        "p",
        "small",
        tr("Similarity ", "মিল ") +
          num(r.support, 3) +
          tr(" · cutoff ", " · সীমা ") +
          num(r.cutoff ?? cutoff, 2),
      ),
    );
    if (selected === "baseline") {
      right.append(
        make("h3", "", tr("Original model", "মূল মডেল")),
        make(
          "p",
          "",
          views[focus] === "latin"
            ? tr(
                "The original model reads Bengali script only. Try Ridge or Paired ridge for Banglish.",
                "মূল মডেল শুধু বাংলা হরফ বোঝে। বাংলিশের জন্য রিজ বা জোড়া রিজ বাছুন।",
              )
            : r.status === "reject"
              ? tr(
                  "No example reached the original model’s fixed cutoff. The slider only adjusts the two ridge models.",
                  "সর্বোচ্চ মিলও মূল মডেলের নির্দিষ্ট সীমার নিচে। স্লাইডার সরালে শুধু দুই রিজ মডেলের সীমা বদলায়।",
                )
              : tr(
                  "The model adds the three highest similarities per topic. The closest example can belong to a different topic.",
                  "মডেলটি প্রতি বিষয়ের সবচেয়ে কাছের তিনটি উদাহরণের মিল যোগ করে। তাই সবচেয়ে কাছের উদাহরণটি অন্য বিষয়েরও হতে পারে।",
                ),
        ),
      );
    } else {
      right.append(make("h3", "", tr("Remove a word", "একটি শব্দ বাদ দিলে")));
      if (r.effects.length) {
        const list = make("div", "tokens"),
          caption = make("p", "small");
        const describe = (item, button) => {
          for (const b of list.children) b.setAttribute("aria-pressed", String(b === button));
          const amount =
            (item.delta > 0 ? "−" : item.delta < 0 ? "+" : "") + num(Math.abs(item.delta), 3);
          caption.textContent = tr(
            "Without “" +
              item.word +
              "”, the raw " +
              topic(r.leader) +
              " score changes by " +
              amount +
              ".",
            "“" + item.word + "” বাদ দিলে " + topic(r.leader) + " স্কোরের পরিবর্তন " + amount + "।",
          );
        };
        r.effects.forEach((item, i) => {
          const b = make("button", "", item.word);
          b.type = "button";
          b.onclick = () => describe(item, b);
          list.append(b);
        });
        describe(r.effects[0], list.children[0]);
        right.append(list, caption);
      } else
        right.append(
          make("p", "small", tr("No overlapping words to inspect.", "বিশ্লেষণের মতো শব্দ মেলেনি।")),
        );
    }
    $("insight").replaceChildren(left, right);
  }
  function renderBook() {
    $("progress").textContent =
      tr("Saved in this tab · ", "এই ট্যাবে সংরক্ষিত · ") +
      num(notes.length) +
      tr(
        notes.length === 1 ? " test. Export before reloading." : " tests. Export before reloading.",
        "টি পরীক্ষা। আবার লোড করার আগে প্রতিবেদন নিন।",
      );
    $("dropCase").disabled = $("saveNotes").disabled = !notes.length;
  }
  function openItem(it, id) {
    slot = it.id - 1;
    selected = id;
    mapModel = id;
    focus = Math.max(
      0,
      it.results.findIndex((r) => !r.correct),
    );
    custom = false;
    configure();
    $("feedback").textContent = "";
    location.hash = "rewrite";
    navigate();
    inspecting = true;
    showEvidence();
    $("caseChoice").focus({ preventScroll: true });
  }
  function renderMap(items) {
    $("caseMap").replaceChildren();
    for (const category of [0, 1, 2, 3, -1]) {
      const row = make("div", "caseRow");
      row.append(make("strong", "groupTitle", topic(category)));
      for (const it of items.filter((g) => g.target === category)) {
        const btn = make("button", "tile"),
          id = make("span", "caseId", num(it.id));
        btn.type = "button";
        btn.append(id);
        const labels = it.results.map((r, j) => forms()[j] + " " + msg(r)).join(", ");
        btn.setAttribute("aria-label", num(it.id) + " · " + topic(category) + " · " + labels);
        btn.title = labels;
        for (const r of it.results)
          btn.append(
            make(
              "span",
              r.correct ? "okTile" : r.status === "answer" ? "wrongTile" : "passTile",
              r.correct ? "✓" : r.status === "answer" ? "×" : "–",
            ),
          );
        btn.onclick = () => openItem(it, mapModel);
        row.append(btn);
      }
      $("caseMap").append(row);
    }
    $("mapKey").textContent = tr(
      "✓ correct     – no decision     × wrong topic. On unrelated questions, rejecting is correct.",
      "✓ সঠিক     – সিদ্ধান্ত নেই     × ভুল বিষয়। অপ্রাসঙ্গিক প্রশ্নে মিল না পেলেই সঠিক।",
    );
  }
  // This overview always describes the published default settings, independent
  // of the visitor's interactive slider and personal examples.
  const reference = lab.report(lab.cases, 0.20).runs.paired.items;
  function drawOverview() {
    $("breakdown").replaceChildren(...[0, 1, 2, 3].map((category) => {
      const flags = reference.filter(item => item.target === category)
        .map(item => item.results.every(result => result.correct));
      const li = make("li");
      const strip = make("span", "strip");
      strip.setAttribute("aria-hidden", "true");
      for (const hit of flags) strip.append(make("span", hit ? "pass" : "", hit ? "✓" : ""));
      li.append(make("span", "", topic(category)), strip,
        make("strong", "", ratio(flags.filter(Boolean).length, flags.length)));
      return li;
    }));
  }
  function board() {
    const data = lab.report(lab.cases, cutoff),
      runs = Object.values(data.runs);
    $("level").textContent = num(cutoff, 2);
    $("cutoff").setAttribute("aria-valuetext", num(cutoff, 2));
    $("scores").replaceChildren(
      ...runs.map(({ summary: s, items }, i) => {
        const card = make("section", "scorecard"),
          total = make("div", "bigstat", ratio(s.allThree, s.inScope));
        card.append(
          make("h3", "", models()[i]),
          total,
          make("p", "small", tr("correct in all three forms", "তিন রূপেই সঠিক")),
        );
        s.columns.forEach((v, j) => {
          const line = make("div", "statline"),
            bar = make("div", "gauge"),
            fill = make("div");
          line.append(make("span", "", forms()[j]), make("strong", "", ratio(v, s.inScope)));
          fill.style.width = (v / s.inScope) * 100 + "%";
          bar.append(fill);
          card.append(line, bar);
        });
        const stats = [
          [tr("No decision", "সিদ্ধান্ত নেই"), ratio(s.abstained, s.total)],
          [tr("Wrong topic", "ভুল বিষয়"), ratio(s.wrong, s.total)],
          [tr("Unrelated rejected", "অপ্রাসঙ্গিক বার্তা বাদ"), ratio(s.rejected, s.unrelated)],
        ];
        for (const [name, v] of stats) {
          const line = make("div", "statline tally");
          line.append(make("span", "", name), make("strong", "", v));
          card.append(line);
        }
        const button = make("button", "review", tr("Inspect a miss", "ভুল দেখুন"));
        const missed = items.filter((it) => it.results.some((r) => !r.correct));
        button.disabled = !missed.length;
        button.onclick = () => {
          const it = missed.find((it) => it.id > slot + 1) || missed[0];
          openItem(it, ids[i]);
          $("mapModel").value = mapModel;
          renderMap(items);
        };
        card.append(button);
        return card;
      }),
    );
    optionList(
      $("mapModel"),
      ids.map((id, i) => [id, models()[i]]),
      mapModel,
    );
    $("mapModel").setAttribute("aria-label", tr("Results model", "ফলাফলের মডেল"));
    $("mapModel").onchange = () => {
      mapModel = $("mapModel").value;
      renderMap(data.runs[mapModel].items);
    };
    renderMap(data.runs[mapModel].items);
    $("benchNote").textContent = tr(
      "The first 24 questions cover four topics. A miss includes a wrong topic or no decision. The last six questions test rejection. The original model only reads Bengali script.",
      "প্রথম ২৪টি প্রশ্ন চারটি বিষয় নিয়ে। ভুল বিষয় বা সিদ্ধান্ত না পাওয়া দুটোই ভুল। শেষ ছয়টি প্রশ্ন অপ্রাসঙ্গিক। মূল মডেল শুধু বাংলা হরফ পড়তে পারে।",
    );
    $("methodCopy").replaceChildren(
      ...tr(
        [
          "Original uses Bengali character fragments to vote across similar messages. Ridge learns four sets of weights from 64 Bangla sentences and 64 paired Latin renderings.",
          "Paired ridge adds a penalty when the two versions of a training sentence get different scores. Compare it with Ridge to isolate the effect of this penalty. The other training inputs are identical.",
          "Both ridge models decline weak matches. If the second score reaches 86% of the best positive score, they mark a close call. Only a rejection counts as correct on unrelated inputs.",
          "Word inspection removes every occurrence of one word and scores the message again. A change shows model sensitivity, not a probability or a causal explanation. Get the data and exact equations in the project README.",
        ],
        [
          "মূল মডেল বাংলা অক্ষরের গুচ্ছ মিলিয়ে বিষয় বেছে নেয়। রিজ মডেল ৬৪টি বাংলা বাক্য ও সেগুলোর ইংরেজি হরফে লেখা রূপ থেকে চারটি বিষয়ের ওজন শেখে।",
          "জোড়া রিজ শেখার সময় একই বাক্যের দুই রূপের স্কোরের পার্থক্য কমানোর চেষ্টা করে। দুই রিজ মডেলের প্রশিক্ষণের তথ্য একই।",
          "মিল কম হলে দুই রিজ মডেলই উত্তর দেয় না। দ্বিতীয় স্কোর প্রথম ধনাত্মক স্কোরের ৮৬% বা বেশি হলে দুটি বিষয় কাছাকাছি দেখায়। অপ্রাসঙ্গিক বার্তায় শুধু মিল না পাওয়া সঠিক।",
          "শব্দ বিশ্লেষণে নির্বাচিত শব্দটি সব জায়গা থেকে বাদ দিয়ে নতুন স্কোর মাপা হয়। এটি সম্ভাবনা নয়। সূত্র ও তথ্য গিটহাবের রিডমিতে পাবেন।",
        ],
      ).map((t) => make("p", "", t)),
    );
  }
  $("caseChoice").onchange = () => {
    slot = Number($("caseChoice").value);
    focus = 1;
    configure();
  };
  $("target").onchange = () => {
    draftTopic = $("target").value;
    invalidate();
  };
  $("which").onchange = () => {
    selected = $("which").value;
    if (last) compare();
  };
  $("experiment").onsubmit = (e) => {
    e.preventDefault();
    compare();
  };
  function tune() {
    cutoff = Number($("cutoff").value) / 100;
    board();
    if (last) compare();
  }
  $("cutoff").oninput = tune;
  $("resetCut").onclick = () => {
    $("cutoff").value = 20;
    tune();
  };
  $("saveCase").onclick = () => {
    const g = group(),
      problem = notes.length >= 100 ? "full" : lab.validate(g, notes);
    if (problem) {
      $("feedback").textContent = errors[problem][bn];
      return;
    }
    notes.push(g);
    draft.fill("");
    draftTopic = "";
    configure();
    $("feedback").textContent = tr(
      "Saved. Enter a new question or export your tests.",
      "সংরক্ষিত হয়েছে। নতুন প্রশ্ন লিখুন বা প্রতিবেদন নিন।",
    );
  };
  $("dropCase").onclick = () => {
    notes.pop();
    if (custom && last) compare();
    renderBook();
    $("feedback").textContent = tr("Last saved test removed.", "শেষ পরীক্ষাটি সরানো হয়েছে।");
  };
  $("downloadBench").onclick = () =>
    download(lab.report(lab.cases, cutoff), "bangla-voice-lab-benchmark.json");
  $("saveNotes").onclick = () =>
    download(lab.report(notes, cutoff), "bangla-voice-lab-field-notes.json");
  $("locale").addEventListener("click", () => {
    configure();
    drawOverview();
    board();
  });
  drawOverview();
  configure();
  board();
})();
