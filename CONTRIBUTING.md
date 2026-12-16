# Your first Bangla Voice Lab contribution

## Join

Use the [volunteer signup](https://github.com/iltutishrak/BanglaVoiceLab/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20Bangla%20Voice%20Lab%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.). Pick a task, replace the choices with your answers and press **Create**. Keep the issue link. A signup records interest only. All GitHub issues are public. Do not post contact details, real private messages, names or student IDs. You can contribute without signing up.

## First task · no coding required

1. Open [Teach](https://bangla-voice-lab.comelystarfish32.chatgpt.site/#lab) or extract the [source ZIP](https://github.com/iltutishrak/BanglaVoiceLab/archive/refs/heads/main.zip), open `index.html` and choose **Teach**. Choose five invented messages in Bengali script, one each about travel, education, agriculture, shopping and something unrelated. Use wording you would say to a friend. Avoid copying the provided examples.
2. Decide what you expect before you test. Use a fresh page with no personal training examples. For the unrelated message, expect **No close match**.
3. Record each result, including close calls and mistakes. Describe one expression the tool missed or one way the translation could feel more natural.
4. If you are comfortable sharing publicly, post your own original examples in your signup issue or a new issue. Use the template below. Share only text you are happy to have used under this project's MIT license. Do not upload anyone else's words. An optional second round in four weeks should use fresh messages.
5. Save the link to your completed report. If another person repeats the test, ask them to note the version and the result.

### Report template

```text
Version or commit:
Browser and interface language:
Message | Expected topic | Actual result
1.
2.
3.
4.
5.
What surprised me:
One suggested improvement:
```

## Small-group workshop · three versions of a question

Work in pairs. One person authors a question, and a second checks whether the meaning survives both rewrites. Swap roles for the next example. Respect natural spellings and accept more than one valid regional expression.

1. Open [Experiment](https://bangla-voice-lab.comelystarfish32.chatgpt.site/#demo) and use sample 1 with **Paired ridge**. Inspect **Conversational Bangla** and explain why the model skips the train question at 0.20. In **Results**, lower the cutoff to 0.19 and inspect samples 1 and 28. Record the gain and the new error, then press **Reset**.
2. In **Write your own**, choose a topic before scoring. Write an original request in standard Bengali, rephrase it in a familiar conversational style, then type that second sentence in Latin letters. Avoid personal details, copied messages and names.
3. Select **Compare versions**. Try switching between **Ridge** and **Paired ridge**. If the prediction changes, record whether it became right, wrong or undecided. Try a higher threshold and explain what you give up.
4. Choose **Save test**. Collect five original questions, including one outside all four topics. The app rejects duplicate training or sample content when saving. **Export tests** before refreshing. Exports rescore all saved questions at the current cutoff and include your text.
5. Ask your partner to use the same release and rerun the report with `node research.cjs --notes bangla-voice-lab-field-notes.json`. If neither person uses Node, compare results manually with the same models and slider settings. Record any disagreements about meaning or labels.
6. Share a summary or a single example you consent to make public. Keep raw exports private by default. Link the resulting issue to a focused fix and run the same comparison again. Use new, unseen questions to check improvements independently.

### What makes a useful report?

Include the version or commit, model, cutoff, intended meaning, number of question families, all-three successes and the failure that taught you the most. Mention any ambiguous labels. State what you authored, reviewed or changed. A completed test or reproduction is useful even when it shows no improvement.

## Technical challenges

- **Text representation.** Compare code-unit n-grams to grapheme clusters. Keep the test families fixed and document changes in support and errors for both scripts.
- **Data quality.** Find synthetic examples where the conversational version shifts the intent. Propose a rewrite with a second reviewer and keep a record of the old wording.
- **Selective prediction.** Inspect a false acceptance and a false rejection. Trace both through the support gate and margin rule. Test on new examples without silently tuning the public benchmark.

## Code or documentation

Fork the repository and make a focused change on a branch. Keep test prompts separate from training sentences. Include a failing example, a test for the improvement and one example of a trade-off. Run `node test.cjs`, `node research.cjs`, `node holdout.cjs` and `node benchmark.cjs`. Check the lab in both languages and at a small screen width. In your pull request, say what you changed, how you checked it, and which issue it addresses.

Respect different dialects. Explain disagreements about labels. Credit collaborators and describe your own work accurately. Only submit work you have the right to share under the MIT license.
