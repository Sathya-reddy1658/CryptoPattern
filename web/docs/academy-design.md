# Academy: the one idea

**One climb, from night to sunrise.** The course starts on a street at 3 am and ends above the clouds with the sun up.

- **Eight skies.** Every level has its own light and scenery. They live in `lib/ui/sky.ts`. A lesson, its opening scene, its reading blocks and the door to the next lesson all take the light of their level.
- **The tower.** `/academy` is a spiral stair of 40 burning candles, one per lesson. Scrolling climbs it. Lessons you finished burn gold. The PRO levels are the top, above the clouds.
- **A lesson is a film you control.** The opening scene is built from that lesson's own numbers and plays as you scroll. Then the text and a large pinned picture move together.
- **Patterns are solid objects** in a dark hall. **Glossary words** each have a small moving drawing.
- **One small 3D engine** (`components/academy/glow/gl.ts`) draws everything, so no page needs the big 3D library.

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
- **Word and guide pages** use the lesson film and the same reading blocks. `lib/ui/openings.ts` picks the picture. A guide that is not listed there gets an example chart.
- **Safety pages** look like paper notices, so they are not mistaken for lessons.

## Calm version
With reduced motion every 3D scene is a finished still picture and nothing is pinned. Without JavaScript the flat drawings stand in for the 3D ones and all text is there.
