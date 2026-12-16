# BanglaAI · বাংলা

**How well does a small classifier understand everyday Bangla?** Try a sentence, see which training example it resembles, and teach the model a different way to say it. The bilingual lab runs in your browser without an API key, installation or account.

[Join the volunteer pilot](https://github.com/iltutishrak/BanglaAI/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20BanglaAI%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.) · [First task](CONTRIBUTING.md) · [Report a problem](https://github.com/iltutishrak/BanglaAI/issues/new)

**বাংলায় শুরু করুন** — কোডিংয়ের অভিজ্ঞতা লাগবে না। নিজের এলাকার ভাষায় পাঁচটি বার্তা বানিয়ে পরীক্ষা করুন। গিটহাবে যোগ দিতে উপরের লিংকে একটি কাজ বেছে নিয়ে ইস্যু জমা দিন। গিটহাবের ইস্যু সবাই দেখতে পাবে। নিজের বা অন্য কারও ব্যক্তিগত তথ্য দেবেন না।

<img src="delta.svg" width="350" alt="A sailboat on a river below the Bengali letter অ" />

## Try it in two minutes

1. Use **Code → Download ZIP** on GitHub. Extract the folder and open **index.html** in your browser. No server is needed.
2. Choose **বাংলা** for the Bengali interface. Enter a made-up message in Bengali script, for example **স্কুলের পরীক্ষা কবে?** Try the same question in your local phrasing.
3. Look at the nearest example. If the prediction misses, select **Teach a new example**, choose a topic and add the message. Test a different sentence to see whether the change helps.
4. Use **Undo last addition** to remove a mistake. **Download dataset** saves a JSON copy of the training data, including your additions. Reloading clears additions. The app never uploads messages or submits a report for you.

## Join a 15-minute pilot

Students, professionals and first-time contributors are welcome. [Open the signup form](https://github.com/iltutishrak/BanglaAI/issues/new?title=Pilot%20signup%20%C2%B7%20Choose%20a%20task&body=I%E2%80%99d%20like%20to%20join%20the%20BanglaAI%20pilot.%0A%0AMy%20task%20(pick%20one)%3A%20test%20five%20messages%20%2F%20review%20Bangla%20wording%20%2F%20improve%20code%20or%20docs%0A%0AI%20can%20try%20a%20second%20round%20in%20four%20weeks%3A%20yes%20%2F%20no%20%2F%20unsure%0A%0AI%20understand%20this%20issue%20and%20my%20GitHub%20username%20are%20public.%20Please%20reply%20here.%20I%20will%20leave%20out%20contact%20details%20and%20private%20messages.), edit the title and answers, and submit the issue. The issue and your GitHub username will be public. Skip personal information. If you prefer to participate privately, reply by direct message to the organizer's original invitation instead.

The pilot is separate from the proposed fellowship. No fellowship enrollment, job or certificate is implied. You can link to your own completed test reports, documentation or code contributions on a résumé.

## How it works

The model compares character trigrams and four-grams using TF-IDF and cosine similarity. It normalizes Unicode and filters some common words. Each topic gets the summed score of its three nearest training messages. The bars show relative shares. They do not measure the probability of a correct answer.

- 64 original starter messages across transport, education, agriculture and shopping.
- A nearest score below 0.20 gives no match. When the runner-up scores at least 86% of the leader, the app flags a close call.
- This is a teaching prototype. It can miss local expressions, short messages, mixed topics and unfamiliar spellings. It does not handle romanized Bangla reliably.

## Development

Run `node test.cjs` and `node benchmark.cjs` with Node.js 20 or newer. No packages required. The benchmark is a known set of 30 AI-authored regression prompts used during development. Its results do not estimate real-world accuracy. Use fresh, unseen questions to measure generalization.

| File | Purpose |
| --- | --- |
| index.html, style.css, delta.svg | Bilingual layout and illustration |
| model.js | Original starter examples, feature extraction and classification |
| app.js | Interaction, local training, language switching and export |
| test.cjs, benchmark.cjs | Automated checks and diagnostic examples |

[Contribution guide](CONTRIBUTING.md) · [MIT license](LICENSE)

