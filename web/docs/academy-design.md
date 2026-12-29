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

## The other pages
- **Hall of patterns** (`components/patterns/hall.tsx`): the shapes stand in a slow circle. Arrows, a drag or the keyboard bring the next one to the front.
- **Gallery** (`components/patterns/library.tsx`, `projector.ts`): one shared 3D drawing paints every card, only while the card is near the screen. The tested result stays on each card, next to chance.
- **Pattern stage** (`components/patterns/stage.tsx`): the pattern builds candle by candle up to the signal, and scrolling plays the ending. "It works" and "It fails" have equal weight. A flat chart is one press away.
- **Glossary** (`components/academy/word-list.tsx`): a deck that deals one word at a time, then a shelf of drawings by level. There are no questions and no scores.
- **Safety guides** stand apart from the others, with red titles.

## Calm version
With reduced motion every picture stands finished and nothing is pinned. Without JavaScript the pictures and all text are in the page.
