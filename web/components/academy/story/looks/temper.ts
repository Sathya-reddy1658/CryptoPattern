/** Styles of lesson 19. */
const css = `
.tuesday .sums { justify-content: center; margin-bottom: 0; text-align: center; }
.cold.tuesday .plot { height: clamp(8rem, 22svh, 22rem); }
.moment { min-height: 1.6rem; color: var(--gold); font-weight: 650; }

.feeling { min-height: 9rem; margin-block: 1.2rem 0.6rem; }
.feeling b { display: block; color: var(--down-text); font-family: var(--font-display); font-size: clamp(1.8rem, 1.4rem + 2vw, 3.2rem); font-weight: 900; font-stretch: 66%; line-height: 1.05; }
.feeling[data-calm="true"] b { color: #7b8098; text-decoration: line-through; text-decoration-thickness: 2px; }
.feeling p { margin-top: 0.5rem; font-size: 1.1rem; font-weight: 600; line-height: 1.4; }
.feeling[data-calm="true"] p { color: var(--gold); }
@media (max-width: 599px) { .feelings .plot { height: 22svh; } }

.toss svg { display: block; width: 100%; margin-block: 0.4rem 1rem; }
.think { margin-top: 1rem; }
.runs { min-height: 1.6rem; margin-top: 0.8rem; color: var(--gold); font-weight: 650; }
.think b { display: block; }

.sign-list { display: grid; gap: 0.6rem; max-width: 44rem; }
.sign-list button { padding: 0.9rem 1rem; border: 1px solid #3a4056; border-left-width: 4px; background: #12141e; color: inherit; font: inherit; font-weight: 600; line-height: 1.35; text-align: left; cursor: pointer; }
.sign-list button[aria-pressed="true"] { border-color: var(--gold); background: rgb(255 197 61 / 0.12); }
.signs figcaption { max-width: 44rem; margin-top: 1.6rem; padding-left: 1rem; border-left: 4px solid #3a4056; line-height: 1.5; }
.signs figcaption[data-loud="true"] { border-color: var(--gold); }
.signs figcaption p + p { margin-top: 0.5rem; }
.sign-end { font-size: 1.25rem; font-weight: 750; }
.signs a { display: inline-block; padding-block: 0.4rem; color: var(--gold); font-size: 1.5rem; font-weight: 800; text-decoration: underline; }

.note-card { display: grid; gap: 0.8rem; max-width: 24rem; margin-top: 1rem; padding: 1.4rem 1.4rem 1.4rem 2.6rem; border: 1px solid rgb(255 197 61 / 0.6); background: rgb(255 197 61 / 0.07); font-weight: 650; list-style: decimal; }
`;
export default css;
