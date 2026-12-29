/** Styles of lesson 4. */
const css = `
.blink::after { display: none; }
.blink-line { position: relative; height: 4rem; }
.blink-line::before { content: ""; position: absolute; inset: 50% 0 auto; border-top: 3px solid rgb(255 255 255 / 0.22); }
.blink-line i { position: absolute; inset: calc(50% - 1px) 0 auto; height: 5px; background: var(--gold); box-shadow: 0 0 1.6rem rgb(255 197 61 / 0.6); transform: scaleX(var(--p, 0)); transform-origin: 0 50%; }
.blink-line b { position: absolute; right: 1.25rem; bottom: calc(50% + 0.6rem); font-size: 1.2rem; }
.blink .open-cash b { font-size: clamp(4.6rem, 3rem + 6.5vw, 10rem); }
.blink[data-stage="asked"] .open-cash b { color: var(--down-text); }
.blink-clock { color: var(--gold); font-size: 1.4rem; font-weight: 700; }
@media (scripting: enabled) { .blink[data-stage="asked"] .open-ask { animation-delay: 0.7s; } .blink[data-stage="wait"] .blink-clock { visibility: hidden; } .blink[data-stage="wait"] .open-then, .blink[data-stage="run"] .open-then { display: none; } }

.slow svg, .gap svg { display: block; width: 100%; max-height: 44svh; font-size: 22px; font-weight: 700; }
.slow .say { min-height: 1.7em; margin-top: 0; }
.slow-way { fill: none; stroke: var(--gold); stroke-width: 4; transition: stroke-dashoffset 0.5s; }
.slow-dot { transition: transform 0.5s; }
@media (max-width: 599px) { .slow svg, .gap svg { font-size: 27px; } }

.three svg { display: block; width: 100%; height: clamp(12rem, 34svh, 22rem); }
.three li { display: grid; grid-template-columns: 1fr auto; column-gap: 1rem; padding-block: 0.75rem; border-bottom: 1px solid rgb(255 255 255 / 0.13); line-height: 1.35; }
.three li b { font-size: 1.25rem; }
.three li span { grid-row: 2; grid-column: 1 / -1; color: var(--soft); }
.three li em { font-style: normal; font-weight: 700; color: var(--soft); text-align: right; }
.three li[data-done="true"] em { color: var(--gold); }
.three li:nth-child(3)[data-done="true"] em { color: var(--down-text); }
.three ul { margin-top: 0.8rem; }

.gap-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 0.8rem; }
.gap-two p { padding-top: 0.7rem; border-top: 2px solid rgb(255 255 255 / 0.3); line-height: 1.25; }
.gap-two strong { display: block; min-height: 2.5em; font-size: 1.1rem; }
.gap-two small { display: block; min-height: 2.6em; color: var(--soft); font-size: 1rem; }
.gap-two b { display: block; margin-top: 0.4rem; color: var(--down-text); font-family: var(--font-display); font-size: clamp(2.6rem, 1.8rem + 3.4vw, 5.2rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.gap-two em { font-style: normal; font-weight: 700; }
.gap-two [data-state="sold"] { border-color: var(--gold); }
.gap-two [data-state="open"] { border-color: var(--down); }
.gap-two [data-state="open"] em { color: var(--down-text); }
.gap-line { fill: none; stroke: #f6f1e8; stroke-width: 4; stroke-linejoin: round; }

.ticket-form { max-width: 34rem; padding: 1.3rem; border: 1px solid rgb(255 255 255 / 0.2); background: #0b0d14; font-weight: 600; }
.ticket-form > div { display: flex; align-items: center; justify-content: space-between; margin-block: 0.4rem 1rem; padding-bottom: 1rem; border-bottom: 1px solid rgb(255 255 255 / 0.16); }
.ticket-form > div > b { font-size: 2.6rem; line-height: 1; }
.ticket-form > p > b { display: block; font-family: var(--font-display); font-size: clamp(3.6rem, 2.6rem + 4vw, 6.4rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.ticket-checks { display: grid; gap: 0.5rem; margin-top: 0.8rem; font-size: 1.2rem; font-weight: 650; counter-reset: c; }
.ticket-checks li::before { counter-increment: c; content: counter(c); display: inline-block; width: 1.7rem; color: var(--gold); }

.drip svg { display: block; width: 100%; }

.order-screen { margin-top: 1rem; padding: 1.1rem; border: 1px solid rgb(255 255 255 / 0.2); background: #0b0d14; }
.order-tabs { display: flex; gap: 1.4rem; margin-bottom: 0.8rem; color: var(--soft); font-weight: 700; }
.order-tabs [data-on] { border-bottom: 2px solid var(--gold); color: #f6f1e8; }
.order-screen > p:not(.order-tabs) { display: flex; justify-content: space-between; padding-block: 0.6rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); font-weight: 600; }
.order-screen b { font-size: 1.3rem; }
.order-screen > p:nth-of-type(3) b { color: var(--gold); }
.order-screen ul { padding-top: 0.7rem; color: var(--soft); }

.cliff-rent { display: grid; gap: 1rem; padding: 7rem 1.25rem 1rem; font-family: var(--font-display); font-weight: 900; font-stretch: 70%; font-size: clamp(2rem, 1.4rem + 2.4vw, 3.6rem); line-height: 1; }
.cliff-rent p { width: fit-content; padding: 1.1rem 1.4rem; border: 1.5px solid rgb(255 255 255 / 0.4); }
.cliff-rent p + p { justify-self: end; border-color: transparent; background: var(--fire); color: #1a0800; }
.cliff .cliff-rent + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-rent { position: absolute; z-index: -1; inset: 0 0 auto 55%; padding: 9rem 4rem 0 0; } .cliff .cliff-rent + .shell { padding-block: clamp(4rem, 12svh, 8rem); } .cliff-rent + .shell .cliff-set { max-width: 34rem; } }
`;
export default css;
