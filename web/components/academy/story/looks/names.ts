/** Styles of lesson 21. */
const css = `
.cold.samename .plot { height: clamp(9rem, 26svh, 22rem); }
.shape-list { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; margin-bottom: 1.2rem; }
.shape-list li { padding: 0.7rem 0.8rem; border: 1px solid #2c3145; color: #c9c6be; font-weight: 650; transition: opacity 0.25s; }
.shape-list svg { display: block; height: 2.4rem; margin-bottom: 0.4rem; }
.shape-list li[data-lit="true"] { border-color: var(--gold); background: rgb(255 197 61 / 0.08); color: var(--gold); }
.shape-list li[data-off="true"] { opacity: 0.4; }
@media (min-width: 900px) { .shape-list { grid-template-columns: repeat(4, 1fr); } .shape-list svg { height: 4.6rem; } }
.all45 .verdict b { min-height: 2em; font-size: clamp(2rem, 1.6rem + 2vw, 3.6rem); }
.scored { min-height: 4.4rem; line-height: 1.45; }
@media (max-width: 599px) { .whatbefore .plot { height: 25svh; } .all45 .plot, .planit .plot { height: 25svh; } }
`;
export default css;
