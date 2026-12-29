/** Styles of lesson 7. */
const css = `
.hours::after { display: none; }
.both { display: block; width: 100%; font-size: 26px; font-weight: 750; }
.hours .both { max-height: 38svh; }
.hours .pull { width: min(100%, 44rem); margin-inline: auto; text-align: left; }
.hours .sums { margin-block: 0.4rem 0.6rem; }
.hours .hold { margin-top: 0.8rem; }
@media (scripting: enabled) { .hours[data-stage="wait"] .open-then { display: none; } }
@media (max-width: 599px) { .hours .open-now { font-size: 1.2rem; } .both { font-size: 32px; } }

.build-say { min-height: 8.6rem; margin-top: 0.8rem; line-height: 1.4; }
.build-say b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(2rem, 1.5rem + 1.8vw, 3.2rem); font-weight: 900; font-stretch: 70%; line-height: 1.1; }
.build-say span { font-size: 1.15rem; }
.build .hold { margin-top: 0; }

.order .picks { margin-top: 1rem; }
.toss { margin-top: 4rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); }
.toss-set { max-width: 44ch; font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }
.toss-sums { display: flex; justify-content: space-between; margin-block: 1rem; font-size: 1.1rem; font-weight: 650; }
.toss-sums p + p { text-align: right; }
.toss-sums b { display: block; font-family: var(--font-display); font-size: clamp(3.4rem, 2.4rem + 4vw, 7rem); font-weight: 900; font-stretch: 66%; line-height: 0.95; }
.toss svg { display: block; width: 100%; }
@media (min-width: 1024px) { .toss { display: grid; grid-template: repeat(4, auto) 1fr / 5fr 7fr; column-gap: 4rem; } .toss > * { grid-column: 1; } .toss svg { grid-area: 1 / 2 / span 5; } }

.falling svg, .after svg { display: block; width: 100%; height: clamp(14rem, 40svh, 27rem); }

.looks ol { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.4rem; }
.looks li { text-align: center; line-height: 1.25; }
.looks svg { width: 100%; max-height: 42svh; margin-bottom: 0.5rem; background: linear-gradient(rgb(255 255 255 / 0.05), transparent); }
.looks b { display: block; font-size: 1.3rem; }
.looks span { display: block; min-height: 2.5em; color: var(--soft); font-size: 1rem; }
.looks li[data-on="true"] span { color: #f6f1e8; font-weight: 650; }
.looks li:nth-child(4)[data-on="true"] span { color: var(--down-text); }

.answer-chart > .shell { display: block; }
.answer-set { margin-block: 1rem 1.4rem; font-size: 1.2rem; }
.after-low { margin-block: 0.6rem 1rem; font-weight: 600; }
.after-low b { color: var(--gold); }

.say-lines { display: grid; gap: 0.3rem; margin-block: 1rem; }
.say-lines li { height: 2.1rem; border-bottom: 1px solid rgb(255 255 255 / 0.3); color: var(--soft); }
.task-look s { margin-left: 0.5rem; color: var(--down-text); font-weight: 700; }

.cliff-twins { display: block; height: 17rem; margin: 5rem auto 0; }
.cliff .cliff-twins + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-twins { position: absolute; right: 8vw; height: 28rem; margin: 7rem 0 0; } .cliff .cliff-twins + .shell { padding-top: clamp(4rem, 12svh, 8rem); } .cliff-twins + .shell .cliff-set { max-width: 40rem; } }
`;
export default css;
