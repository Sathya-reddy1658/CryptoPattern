/** Styles of lesson 5. */
const css = `
.two::after { display: none; }
.two-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: min(calc(100% - 2.5rem), 46rem); margin: 1.2rem auto; font-weight: 600; line-height: 1.25; }
.two-sides > div + div { padding-left: 1rem; border-left: 1px solid rgb(255 255 255 / 0.16); }
.two-tank { position: relative; height: clamp(5.5rem, 17svh, 11rem); overflow: hidden; margin-bottom: 0.8rem; border-bottom: 2px solid #f6f1e8; }
.two-tank i { position: absolute; inset: 0; background: linear-gradient(rgb(255 197 61 / 0.55), rgb(255 197 61 / 0.12)); border-top: 3px solid var(--gold); transform-origin: 0 100%; }
.two-tank u { position: absolute; inset: 0; border-top: 3px solid var(--down); }
.two-sides h3 { font-size: 1.2rem; font-weight: 800; }
.two-sides p b { display: block; font-family: var(--font-display); font-size: clamp(2.1rem, 1.5rem + 2vw, 3.6rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.two-sides p { margin-top: 0.4rem; }
.two-sides [data-owe] b, .two-sides div + div strong { color: var(--down-text); }
.two-sides strong { display: block; min-height: 2.5em; margin-top: 0.5rem; }
@media (scripting: enabled) { .two[data-stage="wait"] .open-after { visibility: hidden; } .two[data-stage="wait"] .open-then { display: none; } .who[data-shown="false"] .open-after { visibility: hidden; } }
@media (max-width: 599px) { .two .open-now { font-size: 1.15rem; } }

.pay-bar { display: flex; height: clamp(5rem, 14svh, 8rem); gap: 3px; }
.pay-bar i { flex-basis: 0; background: #3b4052; }
.pay-bar i:nth-child(2) { background: linear-gradient(#b98d2b, #7c5b16); }
.pay-bar i:nth-child(3) { background: #b22f4b; }
.pay-parts { display: flex; justify-content: space-between; margin-block: 0.7rem 1.2rem; font-weight: 600; line-height: 1.25; }
.pay-parts b { display: block; font-size: 1.35rem; }
.pay-parts li:nth-child(2) b { color: var(--gold); }
.pay-parts li:nth-child(3) { text-align: right; }
.pay-parts li:nth-child(3) b { color: var(--down-text); }
.pot-set { max-width: 44ch; margin-block: 4rem 1.6rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }
.pot svg { width: 100%; overflow: visible; }
.pot .say { min-height: 2.8rem; color: var(--down-text); }

.loan-bars { display: grid; gap: 0.6rem; margin-bottom: 1.4rem; }
.loan-bars p { position: relative; display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; font-weight: 700; }
.loan-bars i { order: 1; width: 100%; height: clamp(2.4rem, 7svh, 4rem); margin-top: 0.2rem; border-right: 4px solid var(--gold); background: linear-gradient(90deg, rgb(255 197 61 / 0.1), rgb(255 197 61 / 0.42)); transform-origin: 0 50%; }
.loan-bars p + p i { border-color: var(--down); background: linear-gradient(90deg, rgb(227 76 102 / 0.12), rgb(227 76 102 / 0.5)); }
.loan-bars :is(span, b) { position: relative; }
.loan-bars b { font-size: 1.4rem; }

.fake-app { max-width: 24rem; padding: 1.3rem; border: 1px solid rgb(255 255 255 / 0.2); background: #0b0d14; font-weight: 600; }
.fake-app > b { display: block; font-family: var(--font-display); font-size: clamp(3.4rem, 2.6rem + 3vw, 5.4rem); font-weight: 900; font-stretch: 66%; line-height: 1.05; color: var(--up); }
.fake-day { color: var(--up); }
.fake-app svg { display: block; width: 100%; height: 5rem; margin-block: 0.8rem; }
.fake-app path { fill: none; stroke: var(--up); stroke-width: 3; vector-effect: non-scaling-stroke; }
.fake-take { display: block; padding: 0.9rem; background: #1b1e29; text-align: center; }
.fake .pull { margin-top: 1.4rem; }
@media (min-width: 1024px) { .fake { display: grid; grid-template-columns: 24rem 1fr; gap: 4rem; align-items: center; } }

.who ul { display: grid; gap: 0.8rem; }
.who ul li { display: grid; grid-template-columns: 1fr auto; column-gap: 1rem; align-items: center; padding: 0.9rem 1.1rem; border-left: 3px solid rgb(255 255 255 / 0.4); background: #12151f; }
.who ul small { grid-column: 1 / -1; color: var(--soft); font-size: 1rem; }
.who ul p { font-size: 1.15rem; font-weight: 650; line-height: 1.3; }
.who ul b { color: var(--down-text); }
.who[data-shown="true"] ul li { border-color: var(--down); }
.who ol { display: grid; gap: 0.5rem; margin-top: 0.8rem; font-size: 1.15rem; font-weight: 650; counter-reset: c; }
.who ol li { padding-left: 1.7rem; text-indent: -1.7rem; }
.who ol li::before { counter-increment: c; content: counter(c); display: inline-block; width: 1.7rem; color: var(--gold); text-indent: 0; }
@media (min-width: 900px) { .who ul { grid-template-columns: repeat(3, 1fr); } .who ul li { align-content: space-between; row-gap: 0.6rem; min-height: 11rem; } }

.back svg { width: min(100%, 24rem); max-height: 42svh; }
@media (min-width: 1024px) { .back svg { width: 100%; } }

.four > div { display: grid; grid-template-columns: 1fr auto; padding-block: 0.6rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); }
.four { margin-top: 1rem; font-weight: 600; }
.four dd:nth-of-type(1) { color: var(--soft); }
.four dd:nth-of-type(2) { grid-column: 1 / -1; color: var(--gold); }
.cliff-mess { display: block; width: 100%; height: clamp(16rem, 44svh, 28rem); padding-top: 5rem; }
.cliff .cliff-mess + .shell { padding-top: 1.5rem; }
`;
export default css;
