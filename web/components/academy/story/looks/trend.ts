/** Styles of lesson 12. */
const css = `
.mood::after { display: none; }
.mood svg { display: block; width: 100%; height: clamp(12rem, 36svh, 24rem); margin-block: 1rem; }
@media (scripting: enabled) { .mood[data-stage="wait"] .open-then { display: none; } }

.rule svg, .twocharts svg, .cheat svg { display: block; width: 100%; height: clamp(11rem, 32svh, 26rem); margin-block: 0.8rem; }
.still svg { display: block; width: 100%; height: clamp(9rem, 26svh, 20rem); }
.lamps { display: grid; gap: 0.4rem; }
.lamps li { display: flex; justify-content: space-between; gap: 1rem; padding: 0.55rem 0.8rem; border-left: 4px solid var(--down); background: #12141e; font-weight: 600; }
.lamps li[data-on="true"] { border-color: var(--up); }
.lamps b { color: var(--down-text); }
.lamps li[data-on="true"] b { color: var(--up); }

.piles svg { display: block; width: 100%; }
.pile-sums { display: flex; justify-content: space-between; gap: 0.6rem; margin-bottom: 1rem; font-weight: 650; }
.pile-sums b { display: block; font-family: var(--font-display); font-size: clamp(2.2rem, 1.6rem + 2.4vw, 4.2rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
@media (scripting: enabled) { .pile-sums:not([data-on="true"]) b { visibility: hidden; } }

.friend-bars { display: grid; gap: 1rem; margin-block: 1.4rem; font-weight: 650; }
.friend-bars b { float: right; font-family: var(--font-display); font-size: 1.9rem; font-weight: 900; font-stretch: 66%; line-height: 1; }
.friend-bars i { display: block; clear: both; height: clamp(1.6rem, 5svh, 3rem); margin-top: 0.3rem; transform-origin: 0 50%; transition: transform 0.4s; }

.trend-sheet { width: 100%; margin-top: 1rem; border-collapse: collapse; text-align: left; }
.trend-sheet :is(th, td) { padding-block: 0.7rem; border-bottom: 1px solid rgb(255 255 255 / 0.2); }
.trend-sheet th { color: var(--gold); }

.cliff-lines { display: block; width: 100%; height: 15rem; margin-top: 5rem; }
.cliff .cliff-lines + .shell { padding-top: 1.5rem; }
`;
export default css;
