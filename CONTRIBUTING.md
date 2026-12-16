# Your first BanglaAI contribution

## Join

Use the [volunteer signup](https://github.com/iltutishrak/BanglaAI/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20BanglaAI%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.). Pick a task, replace the choices with your answers and press **Create**. Keep the issue link. A signup records interest only. All GitHub issues are public. Do not post contact details, real private messages, names or student IDs. You can contribute without signing up.

## First task · no coding required

1. Open the lab from the downloaded ZIP. Choose five invented messages in Bengali script, one each about travel, education, agriculture, shopping and something unrelated. Use wording you would say to a friend. Avoid copying the provided examples.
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

## Code or documentation

Fork the repository and make a focused change on a branch. Keep test prompts separate from training sentences. Include a failing example, a test for the improvement and one example of a trade-off. Run `node test.cjs` and `node benchmark.cjs`. Check the lab in both languages and at a small screen width. In your pull request, say what you changed, how you checked it, and which issue it addresses.

Respect different dialects. Explain disagreements about labels. Credit collaborators and describe your own work accurately. Only submit work you have the right to share under the MIT license.

