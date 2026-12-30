/** Styles of lesson 31. */
const css = `
.cold.towards .plot { height: clamp(7rem, 21svh, 19rem); }
.thought { min-height: 1.3em; font-family: var(--font-display); font-size: clamp(1.7rem, 1.3rem + 2vw, 3.4rem); font-weight: 800; font-stretch: 75%; line-height: 1.1; text-align: center; }
.asks { display: grid; gap: 0 2.5rem; max-width: 60rem; margin-block: 0.6rem 1.2rem; }
.asks button { display: flex; align-items: baseline; gap: 0.7rem; min-height: 3rem; border-bottom: 1px solid #3a4056; text-align: left; font-weight: 650; }
.asks b { min-width: 1.1rem; color: var(--gold); }
.asks i { flex: 1; min-width: 2rem; border-bottom: 1px dotted #7d829a; }
.asks button[aria-pressed="true"] { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 12%, transparent); }
.eightasks .road-say { min-height: 2.8em; }
@media (min-width: 800px) { .asks { grid-template-columns: 1fr 1fr; } }
.eightlines .hold { margin-bottom: 1rem; }
@media (min-width: 1024px) { .plan-page { display: grid; grid-template-columns: 1fr 1fr; column-gap: 4rem; } }
.plan-page { margin-block: 0.4rem 1.2rem; padding: 0; list-style: none; counter-reset: line; }
.plan-page li { display: grid; grid-template-columns: 1.8rem 1fr; padding-block: 0.6rem; border-bottom: 1px solid #3a4056; counter-increment: line; }
.plan-page li::before { content: counter(line); grid-row: span 2; color: var(--gold); font-weight: 800; }
.plan-page span { color: var(--soft); font-size: 0.95rem; }
.plan-page b { line-height: 1.35; transition: opacity 0.35s; }
@media (scripting: enabled) { .plan-page [data-on="false"] b { opacity: 0; } }
.skipit svg { display: block; width: 100%; max-height: 26svh; margin-block: 0.4rem 0.8rem; }
.touched { display: grid; gap: 0.4rem; margin-block: 0.4rem 1.2rem; padding: 0; list-style: none; }
.touched li { display: flex; justify-content: space-between; padding: 0.4rem 0.7rem; border-left: 3px solid #3a4056; color: var(--soft); }
.touched li[data-on="true"] { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 12%, transparent); color: var(--text); font-weight: 700; }
.thirty-days { display: block; width: min(100%, 40rem); max-height: 34svh; margin-inline: auto; }
@media (min-width: 1024px) { .onechange > .touched { grid-area: 1 / 2 / span 8; align-self: start; } }
@media (max-width: 599px) { .sendit .plot, .nothing .plot { height: 25svh; } }
`;
export default css;
