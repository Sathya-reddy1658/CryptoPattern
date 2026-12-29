/** Styles of lesson 8. */
const css = `
.lone { background: radial-gradient(34% 40% at 50% 54%, rgb(255 197 61 / 0.13), transparent 75%), #07080d; }
.lone::after { display: none; }
.lone-candle { display: block; height: clamp(13rem, 40svh, 25rem); margin: 0.8rem auto; }
@media (max-width: 599px) { .lone[data-stage="asked"] .lone-candle { height: 30svh; } }
@media (scripting: enabled) { .lone[data-stage="wait"] .open-then { display: none; } }

.twin svg { display: block; width: 100%; max-height: 48svh; }
.twin .picks { margin-top: 1rem; }
.named { min-height: 7.2rem; margin-block: 0.9rem 0.6rem; line-height: 1.35; }
.named b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(2.7rem, 1.9rem + 3vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.named span { display: block; margin-top: 0.3rem; font-size: 1.2rem; font-weight: 600; }
.named-say { min-height: 3.6rem; }

.next-set { max-width: 44ch; margin-bottom: 1.2rem; font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }
.july { margin-top: 4rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); }
.july-chart { position: relative; margin-bottom: 1rem; }
.july-chart svg { display: block; width: 100%; height: clamp(14rem, 40svh, 27rem); }
.july-chart b { position: absolute; bottom: 0.4rem; color: var(--gold); font-size: 1.15rem; text-shadow: 0 0 6px #07080d, 0 0 6px #07080d; }

.single svg, .pair svg, .star svg, .worked svg { display: block; width: 100%; max-height: 40svh; font-size: 27px; font-weight: 750; }
.morph { transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), fill 0.45s; }
.single .named { min-height: 6.4rem; }

.check li { display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center; padding-block: 0.8rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); }
.check li p { color: var(--soft); line-height: 1.35; }
.check li b { display: block; color: #f6f1e8; font-size: 1.2rem; }
.check li button { min-width: 6.6rem; min-height: 3.1rem; padding-inline: 0.8rem; border: 1.5px solid var(--up); color: var(--up); font-weight: 750; }
.check li button[data-sure="false"] { border-color: var(--down); background: rgb(227 76 102 / 0.18); color: var(--down-text); }
.check-end { margin-block: 1.2rem; color: var(--gold); font-family: var(--font-display); font-size: clamp(2.5rem, 1.8rem + 3vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 1; min-height: 2em; }
.check-end[data-ok="false"] { color: var(--down-text); }
@media (min-width: 900px) { .check-end { min-height: 1em; } }

.test svg { display: block; width: 100%; }
.test rect { transition: fill 0.4s; }

.left-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-block: 1rem; }
.left-two svg { width: 100%; max-width: 12rem; fill: none; }
.left-two p { margin-top: 0.4rem; line-height: 1.3; }
.left-two b { display: block; color: var(--gold); font-size: 1.15rem; }

.cliff-split { display: block; width: 100%; height: 15rem; margin-top: 5rem; }
.cliff .cliff-split + .shell { padding-top: 1.5rem; }
`;
export default css;
