# Academy: every idea is a picture you can touch

For adults who trade with their own money: dark, precise charts, thin lines, gold, green and red only. No cartoon objects, no bouncing, no quizzes, no scores.

- **A lesson** (`components/academy/board-lesson.tsx`) opens with one picture that is complete at once and then moves. Then one picture per "## heading", with short captions, something to drag, the common mistake, and a one-screen summary people can save.
- **What a lesson shows** is written in `lib/ui/boards/<slug>.ts`, one file per free lesson, in English and Hinglish. Each picture names the heading it belongs to (`part`). The full lesson text comes from `content/` and always stays in the page.
- **The kit** (`components/academy/kit/`, types in `lib/ui/board-types.ts`) holds the kinds of pictures. Pick the one that explains the idea best. `tests/lesson-boards.test.ts` checks every board.
- **Honest labels.** Invented numbers carry "Example". Measured numbers name their source and years.
- **PRO lessons** show the title, the promise, the opening and what is inside. The body comes only from the server.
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

## The story form (sample: lesson 1)
Only `what-is-crypto-trading` uses it so far. Words: `lib/ui/stories/first-buy.ts`. Scenes: `components/academy/story/`. `components/views/lesson.tsx` chooses it by slug; the picture version in `lib/ui/boards/` is kept.

1. Open with a moment, before the title. The reader acts first.
2. Leave a question open, and answer it near the end.
3. Let the reader do something in most parts, then explain exactly that.
4. Return to the first moment, now with knowledge.
5. One sentence to keep, one thing to do, then the next problem.

Explain every word, bar and number where it first appears. No right or wrong answers, no scores. Every part keeps its heading and its full text under "Read this part in words".

## The other pages
- **Word pages**: meaning first, then the picture. The list (`components/academy/word-play.tsx`) has no questions and no scores.
- **Guides**: the guide to the 45 tests draws its own table (`components/academy/study-table.tsx`).
- **Safety guides** stand apart from the others, with red titles.
- **Pattern pages** belong to the Patterns work, not to this one.

## Calm version
With reduced motion every picture stands finished and nothing is pinned. Without JavaScript the pictures and all text are in the page.
