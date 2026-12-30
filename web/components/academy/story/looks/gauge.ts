/** Styles of lesson 23. */
const css = `
.sellsignal .sums { justify-content: center; margin-bottom: 0; text-align: center; }
.cold.sellsignal .plot { height: clamp(7rem, 21svh, 20rem); }
.four { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 1.2rem; }
.four div { padding-top: 0.4rem; border-top: 1px solid #3a4056; }
.four dt { color: var(--soft); }
.four dd { font-family: var(--font-display); font-size: clamp(1.8rem, 1.5rem + 1.4vw, 3rem); font-weight: 900; font-stretch: 66%; line-height: 1.05; }
.onesum .pull + .pull { margin-top: 1.2rem; }
.onesum .dial { max-height: 27svh; }
.twosignals > .picks { margin-bottom: 1rem; }
.cleanup .picks { display: grid; grid-template-columns: repeat(3, 1fr); }
@media (max-width: 599px) { .witness .plot, .twojobs .plot, .cleanup .plot, .roomstop .plot { height: 26svh; } }
`;
export default css;
