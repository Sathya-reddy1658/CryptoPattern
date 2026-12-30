# Academy: every idea is a picture you can touch

For adults who trade with their own money: dark, precise charts, thin lines, gold, green and red only. No cartoon objects, no bouncing, no quizzes, no scores.

- **A lesson** is a story (see below). Every part has something to do or an exact picture, and its full text stays in the page under "Read this part in words".
- **The boards** (`lib/ui/boards/<slug>.ts`, drawn by `components/academy/kit/`) are the earlier picture version. Word pages and guides still borrow their pictures through `lib/ui/library-art.ts`, and `tests/lesson-boards.test.ts` checks them.
- **Honest labels.** Invented numbers carry "Example". Measured numbers name their source and years.
- **PRO lessons** open with something to do as well (`components/academy/story/pro.tsx`, words in `lib/ui/stories/pro.ts`), made only from the title, the promise, the opening and the list of what is inside, which are public anyway. The body comes only from the server.
- **Titles** use the wide headline of the site through `<Title>`. Which word is lit is decided in `lib/ui/lit-words.ts`. Big lines and numbers that are not titles stay in the narrow cut.
- **Words and guides** open with a fitting picture from the same kit (`lib/ui/library-art.ts`). Without one, an example chart is used.
- **Each kind of page loads only its own styles**: `hub.css`, `lesson.css`, `shelf.css`, `blocks.css`, `kit/kit.css`, on top of `base.css`.

## Reading blocks
`lib/ui/blocks.ts` looks at the structure of the Markdown, never at its words, and picks a form. New lessons get the same treatment without extra work.

| Markdown | Form |
|---|---|
| Table, two columns of words | Fact tiles |
| Table with one column of sizes | Rows with a bar true to size |
| Table with an empty first heading | Side by side comparison |
| Any other table | Ledger; on a phone each row is a card |
| List of "name: value" | Price tickets |
| Two items that start in bold | A fork, two sides |
| Items that start in bold | Cases, large names |
| Numbered list | Steps on a line |
| Quote | A message; with a list inside, a sheet of paper |
| Paragraph with a long bold sentence | A rule, set large |

## The main page
`components/academy/hub.tsx`. One example chart, before and after, with three plain labels. Level 1 stands large with one button. The other levels open on a tap or from a link such as `/academy#level-3`; their text is always in the page. `lib/ui/plain-lines.ts` holds the plain lines for levels 1 to 3.

## The story form
All 32 free lessons use it. For each lesson: words in `lib/ui/stories/<name>.ts` (English and Hinglish side by side), scenes for the hand in `components/academy/story/<name>-hands.tsx`, the order of the scenes in `<name>.tsx`, its styles in `looks/<name>.ts`, and one line in `story/index.ts`. Scenes belong to the "## headings" by their order, so a new heading in `content/` needs a new scene. `tests/lesson-stories.test.ts` checks that.

1. Open with a moment, before the title. The reader acts first.
2. Leave a question open, and answer it near the end.
3. Let the reader do something in most parts, then explain exactly that.
4. Return to the first moment, now with knowledge.
5. One sentence to keep, one thing to do, then the next problem.

Explain every word, bar and number where it first appears. No right or wrong answers, no scores. Every part keeps its heading and its full text under "Read this part in words".

## The other pages
- **Word pages**: meaning first, then the picture. The list (`components/academy/word-list.tsx`) has no questions and no scores.
- **Safety guides** stand apart from the others, with red titles.
- **Pattern pages** belong to the Patterns work, not to this one.

## Calm version
With reduced motion every picture stands finished and nothing is pinned. Without JavaScript the pictures and all text are in the page.
