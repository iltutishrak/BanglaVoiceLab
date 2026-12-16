# Bangla Voice Lab · বাংলা ভয়েস ল্যাব

**[Open the lab](https://bangla-voice-lab.comelystarfish32.chatgpt.site/)** · [Teach it one example](#teach-the-model-one-new-example) · [Tune and evaluate a model](#tune-and-evaluate-a-model)

**If you type the same question three ways, will a model recognize the same topic?** Try written Bangla, everyday Bangla and Banglish (Bangla typed in Latin letters). Compare three small models, teach one a new example and see where it goes wrong.

The lab sorts typed messages into **Transport, Education, Agriculture** or **Shopping**. It can also decline to pick a topic. “Voice” means the way you phrase things. The lab uses text only and never records audio.

[Download the lab (.zip)](https://github.com/iltutishrak/BanglaVoiceLab/archive/refs/heads/main.zip) · [First contribution](CONTRIBUTING.md) · [Methods and limitations](METHODS.md)

**বাংলায় শুরু করুন** — [ল্যাব খুলুন](https://bangla-voice-lab.comelystarfish32.chatgpt.site/) এবং **বাংলা** চাপুন। **পরীক্ষা** থেকে ৮ নম্বর নমুনাটি দেখুন। একই প্রশ্নের কোন রূপটি মডেল চিনতে পারল না? **ফলাফল** খুলে ন্যূনতম মিল ০.২০ থেকে ০.১০ করে আবার দেখুন।

## Run your first experiment

1. [Open the lab in your browser](https://bangla-voice-lab.comelystarfish32.chatgpt.site/). To run offline, download and extract the ZIP, then open **index.html** in your browser. Keep the other files beside it. You can try the lab without an account, API key or installation.
2. In **Experiment**, choose **Examples** and select **8 · Education**. Set **Model** to **Paired ridge**. Leave **Minimum similarity** at its default of 0.20.
3. Read the three predictions. Each sentence asks which chapter the class covered.

| Form | Question | Prediction |
| --- | --- | --- |
| Written Bangla | আজকের ক্লাসে কোন অধ্যায় পড়ানো হয়েছে? | Education |
| Spoken Bangla | আইজ ক্লাসে কোন চ্যাপ্টারটা পড়াইছে? | No match |
| Banglish | aij class e kon chapter ta poraise? | Education |

Select **Inspect** under **Spoken Bangla**. The closest training sentence has a similarity of **0.189**, just below the **0.20** cutoff. Education has the highest score, but the model needs a closer example before it will answer. Under **Banglish**, inspect the word **class** to see how removing it changes the Education score. This score measures the model’s preference for a topic. It is not a probability.

### Change one setting and check what got worse

Open **Results**. Under **Results by question**, choose **Paired ridge**. Change only **Minimum similarity** to **0.10**. Check the same two questions at each setting by opening tiles 8 and 26.

| What to check | 0.20 | 0.10 |
| --- | --- | --- |
| Sample 8, all three forms | 2 correct | 3 correct |
| Sample 26, written question about salty khichuri | No match | Agriculture |
| Questions correct in all three forms | 11 of 24 | 15 of 24 |
| Wrong topic on individual in-scope messages | 1 of 72 | 5 of 72 |
| Unrelated messages correctly rejected | 17 of 18 | 8 of 18 |

Lowering the cutoff helped with the classroom question. It also made the model label a cooking question as Agriculture. **Which error would cost more if you used this model to route support requests?** Record your choice and explain why. Press **Reset** in Results to restore 0.20. The slider changes the decision rule for both ridge models without retraining them.

## Teach the model one new example

**Teach** uses a separate Bengali-only classifier. Start with its 64 examples. This experiment leaves **Experiment** and **Results** unchanged.

1. Enter each test message below in **Bengali text** and click **View result**. Write down the initial predictions.
2. Replace the text with **খেয়াঘাটে মাঝি পাব কি?** (“Can I find a boatman at the ferry landing?”). Click **Teach a new example**, choose **Transport** and click **Add example**.
3. Run both test messages again. Neither is the sentence you taught.

| Test message | Expected | Before | After |
| --- | --- | --- | --- |
| সন্ধ্যায় খেয়াঘাটে মাঝি থাকে? | Transport | No close match | Transport |
| খেয়াঘাটে বিদ্যুৎ নেই। | No close match | No close match | Transport |

The second message reports a power outage. Both messages mention the ferry landing, so matching fragments of **খেয়াঘাটে** can now mislead the model. Try **Undo last addition** and teach a different transport sentence. Can you get the first one right while leaving the second unanswered?

**Download dataset** saves your edited training examples. Reloading clears your additions. The sandbox rebuilds a nearest-neighbor classifier each time you add an example.

## Test your own wording

In **Experiment**, select **Write your own**. Choose **Expected topic** before you see a prediction. Invent a new question, write it as you would say it to a friend, then type that second version in Latin letters. Choose **Compare versions** and **Save test**. Include a question **Outside the four topics** to catch false matches.

Use **Export tests** before reloading. The export includes your text and recalculates all saved tests at the current cutoff. Keep it private by default. The app never sends us your examples. Use made-up messages without names or contact details.

## How the models compare

All three models use short character sequences. The original compares a message with 64 Bengali examples and lets the closest examples vote. Ridge learns a weight for each sequence and topic using those 64 examples plus 64 Banglish versions. Paired ridge uses the same data and adds a penalty when the two versions of a training sentence receive different scores.

The development set has **30 synthetic questions**, each in three forms. Of these, 24 belong to the four topics and six are unrelated. The first four columns below count questions. The last three count individual messages. All results use the default cutoff of 0.20.

| Model | Written /24 | Spoken /24 | Banglish /24 | All three /24 | No decision /72 | Wrong /72 | Reject unrelated /18 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 13 | 12 | 0 | 0 | 47 | 0 | 18 |
| Ridge | 16 | 13 | 15 | 11 | 28 | 0 | 17 |
| Paired ridge | 16 | 13 | 15 | 11 | 27 | 1 | 17 |

**Pairing did not improve three-way correctness here.** The extra answer from paired ridge was wrong. Open sample 3 to inspect a ferry question the model called Education. The original has no Latin-script support. Its zero on Banglish reflects a design limitation. All 30 question families are synthetic development examples, separate from training. No speaker or district was evaluated.

[Read the method, equations and limitations](METHODS.md) · [Inspect the input data](corpus.js) · [See the solver](engine.js)

## Tune and evaluate a model

**What would count as an improvement?** Choose a goal before tuning. For example, aim to get more questions right in all three forms without increasing wrong answers or accepting more unrelated messages. Keep the test questions and their expected topics fixed.

For a coding experiment, extract the ZIP and open a terminal in the folder containing `engine.js`. Run `node --version` to check for Node.js 20 or newer. No packages are needed.

Copy this command to fit paired ridge twice. It changes only `lambda`, the penalty on large model weights. Both runs use the same 64 training pairs, pairing strength of 2, similarity cutoff of 0.20 and 90 test messages. This runs in memory and leaves your files unchanged.

```sh
node research.cjs --lambda 0.90
```

| Training run | All three /24 | Correct /72 | Wrong /72 | Skipped /72 | Unrelated rejected /18 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Default, 0.45 | 11 | 44 | 1 | 27 | 17 |
| Candidate, 0.90 | 11 | 43 | 0 | 29 | 17 |

Compare the `paired` and `candidate` rows. The second table lists every changed decision. A `tie` means two topics were too close to call. A `reject` means the model found too little evidence. Both count as skips on in-scope messages. Only a rejection is correct for an unrelated message.

**Did it help?** Two Banglish decisions changed. The model stopped guessing the wrong topic on sample 3 and stopped giving the right answer on sample 9. Both became close calls. It got zero additional questions right, so keep 0.45 for the goal above.

Try replacing only `0.90` with your own positive value. Record gains, losses and skips. Once you choose a setting, have someone else write fresh questions, including unrelated ones. Keep those questions out of training and tuning. Compare both settings once on that new set before claiming the change helps other users.

To check the same candidate on fresh data, use **Export tests** as described above. Put the file beside `research.cjs` in your local copy. The command below scores both models on the same questions at the same cutoff. Keep the export and any JSON results out of your Git commit.

```sh
node research.cjs --notes bangla-voice-lab-field-notes.json --threshold 0.20 --lambda 0.90
```

## Run the checks

Use Node.js 20+ from this folder. No packages to install.

```sh
node test.cjs
node research.cjs
node research.cjs --threshold 0.10
node research.cjs --threshold 0.20 --json
node holdout.cjs
node benchmark.cjs
```

- **test.cjs** checks model fitting, abstention, input validation, word deletion, leakage and reproducible output.
- **research.cjs** summarizes the 30 questions above. Add `--json` to see each prediction. Recompute a volunteer export with `node research.cjs --notes bangla-voice-lab-field-notes.json`. This reads the question groups and threshold and recalculates predictions. It does not trust the exported scores.
- **holdout.cjs** removes a whole training pair per fold and refits from scratch. Both ridge models get both scripts right in 32 of 64 folds. This is a separate test from the 30 question families.
- **benchmark.cjs** keeps the earlier single-script regression check. Its prompts informed development.

## Join the 15-minute pilot

Start with [five invented messages](CONTRIBUTING.md). No coding experience required. Students, freelancers and professionals are welcome.

- **Public signup** — [Join the volunteer pilot](https://github.com/iltutishrak/BanglaVoiceLab/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20Bangla%20Voice%20Lab%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.). Choose one task, replace the options with your answers and submit the issue. Your GitHub username and answers will be public. Leave out personal details.
- **Private signup** — Email the address in the original invitation with the subject **Bangla Voice Lab** and mention one task you want to try.
- **Already have a finding?** [Report a problem](https://github.com/iltutishrak/BanglaVoiceLab/issues/new). Include the version, model, setting, expected result, actual result and one example another person can reproduce. Share only original text you are comfortable making public.

**অংশ নিতে চাইলে** নিজের এলাকার ভাষায় পাঁচটি বার্তা বানিয়ে পরীক্ষা করুন। গিটহাবে আপনার নাম ও লেখা সবাই দেখতে পাবেন। ব্যক্তিগত তথ্য দেবেন না। চাইলে আমন্ত্রণে দেওয়া ইমেইলে **Bangla Voice Lab** বিষয় লিখে যোগাযোগ করুন।

### What would you like to improve?

- **Language reviewers** can flag a rewrite that changed the meaning and suggest a more natural version.
- **Developers** can change one spelling rule in a fork, rerun the same checks and report both gains and regressions. Try fresh questions before claiming the change generalizes.
- **Interview prep** can start with a short write-up of what you tested, what failed and what you would try next. Link your own completed report, documentation or pull request on your résumé.

We’re starting small. Tell us which part was useful, where you got stuck and what you want to build next. If enough people participate, we’ll use recurring feedback to choose a more complex project. The volunteer pilot is separate from the proposed fellowship.

[Contribution guide and report template](CONTRIBUTING.md) · [MIT license](LICENSE)
