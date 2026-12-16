# BanglaAI · Rewrite Lab

**Can a model keep the topic straight when someone switches from written Bangla to everyday phrasing, then types the same words in Latin letters?** Test three local classifiers, inspect the words that move a score, and build a replayable set of your own questions. Runs offline in English or বাংলা.

[Join the volunteer pilot](https://github.com/iltutishrak/BanglaAI/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20BanglaAI%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.) · [First task](CONTRIBUTING.md) · [Report a problem](https://github.com/iltutishrak/BanglaAI/issues/new)

**বাংলায় শুরু করুন** — কোডিংয়ের অভিজ্ঞতা লাগবে না। নিজের এলাকার ভাষায় পাঁচটি বার্তা বানিয়ে পরীক্ষা করুন। গিটহাবে যোগ দিতে উপরের লিংকে একটি কাজ বেছে নিয়ে ইস্যু জমা দিন। গিটহাবের ইস্যু সবাই দেখতে পাবে। নিজের বা অন্য কারও ব্যক্তিগত তথ্য দেবেন না।

<img src="delta.svg" width="350" alt="A sailboat on a river below the Bengali letter অ" />

## Start with one failure

[Download the lab](https://github.com/iltutishrak/BanglaAI/archive/refs/heads/main.zip), extract it, and open **index.html**. No API keys, build step or account required. Click **Run an experiment**. Sample 8 asks which chapter was taught in class.

| Form | Message | Paired ridge at 0.20 |
| --- | --- | --- |
| Written | আজকের ক্লাসে কোন অধ্যায় পড়ানো হয়েছে? | Education |
| Conversational | আইজ ক্লাসে কোন চ্যাপ্টারটা পড়াইছে? | No match |
| Banglish | aij class e kon chapter ta poraise? | Education |

Choose **Inspect** on each sentence. The model has strong evidence for *class* in the Latin version. An equivalent Bengali sentence can still fall below its similarity cutoff. Select a word to see the change in the leading class score when all occurrences of that word are removed.

**Try a counterexample.** Open **Write your own**, choose the expected topic first, and express one idea three ways. Click **Compare versions**, then **Save test**. Export your notes before reloading. Only use text you wrote for this purpose. The app never submits examples to us. Exports include the original text and evaluation settings.

## What changed when we trained on pairs?

The original classifier sees 64 Bengali messages. Two other models each see those same messages and 64 Banglish renderings. One adds a penalty for disagreement between the two renderings of each training example. The comparison between the two ridge models isolates this change.

| Model | Written /24 | Spoken /24 | Banglish /24 | All three /24 | Abstain /72 | Wrong /72 | Reject unrelated /18 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 13 | 12 | 0 | 0 | 47 | 0 | 18 |
| Ridge | 16 | 13 | 15 | 11 | 28 | 0 | 17 |
| Paired ridge | 16 | 13 | 15 | 11 | 27 | 1 | 17 |

**Pairing did not improve three-way correctness here.** The extra answer from paired ridge was wrong. Open sample 3 to inspect a ferry question the model called Education. The original has no Latin-script support. Its zero on Banglish reflects a design limitation. All 30 question families are synthetic development examples, separate from training. No speaker or district was evaluated.

The more cautious a model is, the easier it is to hide errors by refusing to answer. Try **Benchmark** and change the minimum similarity. For paired ridge at 0.10, 56 of 72 in-scope messages are correct but only 8 of 18 unrelated messages are declined. At 0.30 those counts become 14 and 18. Compare the costs for your use case.

[Read the method, equations and limitations](METHODS.md) · [Inspect the input data](corpus.js) · [See the solver](engine.js)

## Run the checks

Use Node.js 20+ from this folder. No packages to install.

```sh
node test.cjs
node research.cjs
node research.cjs --threshold 0.30 --json
node holdout.cjs
node benchmark.cjs
```

- **test.cjs** checks model fitting, abstention, input validation, word deletion, leakage and reproducible output.
- **research.cjs** reports the 30 three-way questions above. Recompute a volunteer export with `node research.cjs --notes banglaai-field-notes.json`. This reads the question groups and threshold and recalculates predictions. It does not trust the exported scores.
- **holdout.cjs** removes a whole training pair per fold and refits from scratch. Both ridge models get both scripts right in 32 of 64 folds. This is a separate test from the 30 question families.
- **benchmark.cjs** keeps the earlier single-script regression check. Its prompts informed development.
- **Teach** opens the original classifier's sandbox. Changes and undo apply only there. The lab uses immutable training snapshots. Download the sandbox dataset to keep local changes.

## Join a 15-minute pilot

Students, professionals and first-time contributors are welcome. [Open the signup form](https://github.com/iltutishrak/BanglaAI/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20BanglaAI%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.), edit the title and answers, and submit the issue. The issue and your GitHub username will be public. Skip personal information. If you prefer to participate privately, reply by direct message to the organizer's original invitation instead.

The pilot is separate from the proposed fellowship. No fellowship enrollment, job or certificate is implied. You can link to your own completed test reports, documentation or code contributions on a résumé.

## Where contributors can help

- **Speakers:** check whether a rewrite preserves the original intent. Document ambiguity before suggesting a label.
- **Developers:** improve variation in romanization, inspect false accepts and compare both gains and regressions on identical inputs.
- **Mentors:** run the [small-group workshop](CONTRIBUTING.md) and help a new contributor reproduce a peer's result.

This is an independent learning project. We welcome critical reports, including results that contradict the hypothesis.

[Contribution guide](CONTRIBUTING.md) · [MIT license](LICENSE)
