/** Styles of lesson 29. */
const css = `
.cold.skipped .plot { height: clamp(8rem, 28svh, 23rem); }
.aftercosts svg, .thirty svg, .prettiest svg, .forward svg { display: block; width: 100%; max-height: 32svh; margin-block: 0.4rem 0.8rem; }
.aftercosts .pull { margin-top: 1.2rem; }
.tally > p { min-height: 2.8em; margin-block: 0.6rem; font-weight: 650; line-height: 1.35; }
.tally dl { display: grid; grid-template-columns: repeat(5, auto); gap: 0.5rem; border-block: 1px solid #3a4056; padding-block: 0.6rem; }
.tally dt { color: var(--soft); font-size: 0.85rem; }
.tally dd { font-size: clamp(0.85rem, 0.75rem + 0.4vw, 1.1rem); font-weight: 750; white-space: nowrap; }
.tally [data-ink="up"] { color: var(--up); }
.tally [data-ink="down"] { color: var(--down-text); }
.tallysheet table { width: 100%; margin-block: 0.8rem; border-collapse: collapse; font-size: clamp(0.82rem, 0.72rem + 0.5vw, 1.1rem); }
.tallysheet :is(td, th) { padding: 0.6rem 0.25rem; border-bottom: 1px solid #3a4056; text-align: left; white-space: nowrap; }
.tallysheet th { color: var(--soft); font-weight: 600; }
.tallysheet tr[data-gone="true"] { opacity: 0.25; text-decoration: line-through; }
.second { margin-top: 3.5rem; }
.second-set { max-width: 44rem; margin-bottom: 1rem; font-size: clamp(1.15rem, 1rem + 0.6vw, 1.5rem); line-height: 1.4; }
.tenbars { display: block; width: 100%; max-height: 32svh; }
@media (max-width: 599px) { .coverup .plot { height: 25svh; } }
`;
export default css;
