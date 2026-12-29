# Content

Owned by the Content and SEO session (branch `content-seo`).

| Path | What it is |
|---|---|
| `course.json` | The course map: 8 levels, 40 lessons, titles, promises and who can read each one. Lesson files must match it |
| `<locale>/lessons/` | The 32 free lessons of "Zero to Pro", at `/academy/<slug>`. The 8 PRO lessons are **not here**: this repo is public. Their previews come from `course.json`, and their text lives in `content-pro/` on the local branch `content-pro`, which must never be pushed |
| `<locale>/patterns/` | 45 patterns, at `/academy/patterns/<slug>` |
| `<locale>/glossary/` | 65 terms, at `/academy/glossary/<slug>` |
| `<locale>/guides/`, `<locale>/safety/` | 16 guides and 3 scam pages. **Both** live at `/academy/guides/<slug>` |
| `<locale>/pages/` | How to use, About, FAQ, Risk, Privacy, at `/<slug>` |
| `<locale>/copy/*.json` | Words for the homepage, signals, results, academy, PRO and tools. Same keys in both languages |
| `<locale>/scripts/<lesson>.md` | Video scripts for the owner. Not for the site |
| `shapes/<pattern>.json` | Model candles for the 3D scenes |
| `disclaimer.json` | The risk line. The English text is the exact ASCI wording. Do not edit it |

Pages are plain Markdown with tables. No custom components. The title is the page's H1, so bodies start at H2.

**Frontmatter** is one `key: value` per line, each value written as JSON. Extra keys:
- Lessons: `module` (1 to 5, names in `copy/home.json`) and `animations`, a list of `{ after, show }`. `after` is the exact heading the animation follows. `show` says what to draw.
- Glossary: `group` (names in `copy/academy.json`) and `chart`, a chart idea that also works as alt text.

**Shapes** hold `candles` (open, high, low, close in made-up units), `patternCandles` (first and last), `signalCandle`, `parts` (labels to pin to a candle, both languages), `lines` (from and to, as `[candle, price]`) and `levels` (entry, stop, target). Always label them as a model, not real prices. Rebuild with `node study/shapes.mjs`. It stops if our own detector does not recognise a shape.

**Placeholders:** `[OWNER: ...]` and `[OWNER VIDEO: ...]` mark what only the owner can supply. They must not reach a public page.

**Publishing a page:** read it, replace every placeholder, correct anything wrong, set `updated` to today, change `status` to `"reviewed"`. Then run `node content/check.mjs`. It fails on forbidden words, broken links, wrong study numbers, missing translations, dull or repeated openings, near-copies and leftover placeholders in reviewed pages. After adding links, run `node content/link-map.mjs`.
