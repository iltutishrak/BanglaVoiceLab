# Methods and model card

## Question

Does encouraging paired training messages to produce similar outputs help classification survive a change in register and script? Each item has an intended topic and three text variants. The interface calls the everyday rewrite **Conversational Bangla**. The code and command-line reports use `spoken` for that text and `latin` for Banglish. All inputs are text. No audio processing, generative model or dialect identification is involved.

## Inputs and scope

- The 64 Bengali seed sentences in [model.js](model.js) have four labels, 16 sentences each. [corpus.js](corpus.js) pairs them in order with 64 Latin spellings. The starter texts and development probes are AI-generated and have not been independently validated by speakers. No private messages, speaker samples or geographical labels were collected.
- The development set contains 6 original question families per topic plus 6 unrelated families. Each has a written form, a conversational rewrite, and one possible Latin rendering of that rewrite. The spellings are illustrative. Different people may interpret the same phrasing differently.
- We keep both scripts of a seed together and all three forms of a probe together. The lab checks each new test against training messages, built-in samples and earlier saved tests. A match on normalized words or proportional counts of character sequences in either model blocks saving and replay.
- For this check, the lab divides each nonempty set of counts by their greatest common divisor. Pasting a question twice multiplies all counts by two, so it still matches the original. Training and prediction use the original counts. This conservative check can flag intentional repetition and can miss paraphrases.
- The small development set was visible to developers. Do not use its results to rank dialects, evaluate speakers or claim population accuracy.

## Three models

**Original.** The Bengali-only baseline uses normalized character trigram and four-gram TF-IDF. It sums the three strongest cosine similarities per topic. The first class wins unless the best neighbor is below 0.20 or the runner-up class has at least 86% of the top score. The baseline uses no Banglish training examples.

**Ridge.** Tokenize using Unicode NFC, strip zero-width joiners, lowercase Latin words, remove a fixed set of common function words and take word-boundary-padded character trigrams and four-grams. A feature with count $c$ and document frequency $d$ in $n$ training documents receives weight

$$
(1+\log c)\left(1+\log\frac{1+n}{1+d}\right).
$$

L2-normalize each message. Unseen fragments contribute to the query norm with $d=0$ and cannot contribute a dot product against training. This reduces support for unfamiliar spellings. These are code-unit features within the supported alphabets, not grapheme clusters.

**Paired ridge.** Use the same 128 examples, features and one-hot labels as Ridge. Let $X$ be the training design matrix, $Y$ the label matrix, $W$ the weights, and $D$ the incidence matrix with one row per pair, containing $+1$ and $-1$ at the two paired positions. Minimize

$$
\|XW-Y\|_F^2 + \lambda\|W\|_F^2 + \mu\|DXW\|_F^2.
$$

Ridge uses $\mu=0$ and paired ridge uses $\mu=2$. Both use $\lambda=0.45$. The last term penalizes disagreement in **scores** without assuming that the character sets overlap. It cannot infer the meaning of arbitrary unseen words.

### Implementation

The paired labels are identical, so $DY=0$. Write $M=I+\mu D^T D$ and $K=XX^T$. Solving the normal equations gives

$$
W=X^T (K+\lambda M^{-1})^{-1}Y.
$$

Since pairs are disjoint, each diagonal block of $M^{-1}$ has diagonal entries $(1+\mu)/(1+2\mu)$ and off-diagonal entries $\mu/(1+2\mu)$. The implementation solves a positive definite 128 × 128 system with one Cholesky factorization for all four right-hand sides. It collapses the dual solution into sparse feature weights for repeated scoring. Fit cost is cubic in training messages after forming the Gram matrix, with quadratic memory for the solve. The browser version is designed for small datasets.

### Decisions and word deletion

A model declines when the best training cosine is below the chosen threshold, or the leading ridge score is effectively nonpositive. With adequate support, a runner-up score at least 86% of the leader triggers a close call. Neither produces a topic label. The default threshold is 0.20 and the slider changes only the two ridge models. The nearest training item can belong to a different class than the winner.

For word $w$, the UI reports $f_c(x_{-w})-f_c(x)$ for the original leading class $c$. The JSON engine's internal effect value has the opposite sign. Removing all occurrences changes token content and normalization. A score is an uncalibrated model output, and deletion measures sensitivity. It cannot establish causality.

## Evaluation protocol

1. Freeze the seed set, preprocessing, model settings and topic definitions. Select an expected topic before entering any prediction. For new comparisons, label material with a second reviewer and resolve disagreements before evaluation.
2. Report exact hits for each form and success on **all three** forms of a family. Matching incorrect answers never count as success. Report losses (correct written, missed spoken), recoveries, abstentions and wrong labels separately. A close call is not a successful rejection of an unrelated message.
3. Use the same families for both model variants. Compare paired changes at family level. Never treat the three related messages as independent samples. A new dialect or geography claim needs a separately reviewed speaker sample with appropriate permission.
4. Save the release commit, threshold, input hashes and output JSON. If you tune on failures, collect a fresh evaluation set for the next generalization claim. No private text belongs in an issue or repository.

### Reproducing the landing page figure

The research chart uses Paired ridge at a fixed cutoff of 0.20. Each box represents one in-scope synthetic question. A check requires three correct labels. At the default settings, Transport has 1 of 6, Education 2 of 6, Agriculture 3 of 6 and Shopping 5 of 6. This totals 11 of 24. The six unrelated questions are evaluated separately. Changing the interactive cutoff updates Experiment and Results while the chart keeps this reference point.

Run `node research.cjs --threshold 0.20 --json` and inspect `runs.paired.items`. For each item with a nonnegative `target`, count it once if every entry in `results` has `correct` set to true. Group by target for the four rows. The tiny synthetic sample does not support a ranking of topics for real users.

### Paired leave-one-out

In [holdout.cjs](holdout.cjs) every fold excludes both renderings of one training message before computing document frequencies or solving the model. Original sees the remaining 63 Bengali rows. Each ridge model sees 63 pairs. This evaluates within-seed vocabulary, independently of the synthetic rewrite probes. All figures use a 0.20 threshold.

| Model | Script | Right | Wrong | Low support | Close call |
| --- | --- | ---: | ---: | ---: | ---: |
| Original | Bengali | 34 | 6 | 18 | 6 |
| Ridge | Bengali | 36 | 6 | 17 | 5 |
| Ridge | Latin | 42 | 7 | 12 | 3 |
| Paired ridge | Bengali | 35 | 5 | 17 | 7 |
| Paired ridge | Latin | 42 | 7 | 12 | 3 |

Use `node holdout.cjs --json` to see individual decisions. The training script pairing is synthetic. A high score here would still need confirmation on fresh contributions.

## Data handling

The app runs locally and does not record names, locations or device identifiers. Field notes are volatile until exported. The JSON contains all three texts, intended topic, per-model outputs and threshold. These are unverified, user-labeled tests. Never use an export as proof of someone's identity or independent participation. A reviewed, dated task report or pull request documents the actual contribution.
