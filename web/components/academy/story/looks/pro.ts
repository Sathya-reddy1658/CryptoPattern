/** Styles of the openings of the PRO lessons. */
const css = `
.cold:is(.rent, .wild, .threeanswers, .apart) .plot { height: clamp(8rem, 25svh, 21rem); }
.cold.protwins .plot { height: clamp(7rem, 22svh, 20rem); }
.cold:is(.rent, .half, .sorted) .sums { justify-content: center; margin-bottom: 0.4rem; text-align: center; }
.protwins .twins p { min-height: 2.8em; margin-top: 0.5rem; text-align: center; line-height: 1.3; }
.wall-book, .two-sums { display: block; width: min(100%, 46rem); max-height: 34svh; margin-inline: auto; }
.wall-book .big rect { transition: opacity 0.4s 0.5s; }
.wall-book .big[data-gone="true"] rect { opacity: 0; }
.thought { min-height: 1.3em; font-family: var(--font-display); font-size: clamp(1.7rem, 1.3rem + 2vw, 3.4rem); font-weight: 800; font-stretch: 75%; line-height: 1.1; text-align: center; }
.opened { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.6rem; max-width: 46rem; margin: 0.6rem auto 0; text-align: center; }
.opened dt { color: var(--soft); }
.opened dd { min-height: 2.6em; font-weight: 750; line-height: 1.3; }
.opened [data-on="true"] dd { color: var(--down-text); }
.setups { display: grid; gap: 0.8rem; max-width: 40rem; margin-inline: auto; }
.setups div { display: grid; grid-template-columns: 1fr auto; font-size: 1.15rem; font-weight: 700; }
.setups i { grid-column: 1 / -1; height: 0.5rem; margin-top: 0.3rem; background: var(--gold); transform-origin: 0 50%; transition: transform 0.4s; }
.setups i[data-ink="down"] { background: var(--down); }
.setups dd[data-ink="down"] { color: var(--down-text); }
.pro-lead { font-size: clamp(1.15rem, 1rem + 0.7vw, 1.5rem); line-height: 1.5; }
`;
export default css;
