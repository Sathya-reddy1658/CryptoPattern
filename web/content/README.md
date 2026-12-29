# Content

Owned by the Content and SEO session (branch `content-seo`).

- `<locale>/<type>/<slug>.mdx`: pages. The same slug is used in `en` and `hinglish`.
- `<locale>/pages/`: About, Method and Corrections. They live at `/about`, `/method`, `/corrections`.
- `<locale>/guides/we-tested-15-patterns.mdx`: the main study article.
- `<locale>/glossary/a-z.mdx`: the short-definition page.
- `<locale>/quizzes/<lesson-slug>.json`: 3 questions per lesson. `quizId`, question ids and option ids fit `QuizResultRequest`.
- `<locale>/quizzes/kaunsa-trader-hai-tu.json`: the personality quiz. Send the result `key` as `outcome`.
- `disclaimer.json`: the risk line. The English text is the exact ASCI wording. Do not edit it.

Pages are plain Markdown with tables. No custom components. The title is the page's H1, so bodies start at H2.

**Frontmatter** is one `key: value` per line, with each value written as JSON. That is also valid YAML.

**Placeholders:** `[OWNER: ...]` and `[OWNER VIDEO: ...]` mark what only the owner can supply. They must not reach a public page.

**Publishing a page:** read it, replace every placeholder, correct anything wrong, set `updated` to today, change `status` to `"reviewed"`. Then run:

```bash
node content/check.mjs
```

It fails on forbidden words, broken links, wrong study numbers, missing translations, copied sentences and leftover placeholders in reviewed pages.
