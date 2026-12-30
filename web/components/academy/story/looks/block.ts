/** Styles of lesson 25. */
const css = `
.cold.goback .plot { height: clamp(8rem, 27svh, 22rem); }
@media (min-width: 800px) { .switches { grid-template-columns: 1fr 1fr; } }
.switches { display: grid; gap: 0.6rem; margin-block: 0.6rem 1.2rem; }
.switches button { padding: 0.85rem 1rem; border: 1px solid #3a4056; border-left: 4px solid var(--gold); background: #12141e; font-weight: 650; line-height: 1.3; text-align: left; }
.switches button[data-weak="true"] { border-left-color: var(--down); background: color-mix(in srgb, var(--down) 12%, #12141e); }
.hole { display: block; width: min(100%, 34rem); margin-inline: auto; }
@media (max-width: 599px) { .foursteps .plot, .comesback .plot, .bigbuyer .plot { height: 26svh; } }
`;
export default css;
