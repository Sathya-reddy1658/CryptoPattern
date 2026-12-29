/** Styles of lesson 6. */
const css = `
.live::after { display: none; }
.live-chart { position: relative; width: min(100%, 78rem); margin-inline: auto; }
.evening { display: block; width: 100%; max-height: 46svh; font-size: 24px; font-weight: 700; }
.live .evening { max-height: 30svh; }
.live-clock { display: block; padding-inline: 1.25rem; margin-bottom: 0.4rem; font-family: var(--font-display); font-size: clamp(2.6rem, 1.8rem + 3vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.live[data-stage="asked"] .live-clock { color: var(--gold); }
.live [data-loss] { color: var(--down-text); }
@media (scripting: enabled) { .live:not([data-stage="asked"]) .open-then { display: none; } }
@media (max-width: 599px) { .live .open-now { font-size: 1.15rem; } .evening { font-size: 28px; } }

.noodles svg, .alert svg { display: block; width: 100%; height: clamp(14rem, 40svh, 26rem); }

.seven-screen { border: 1px solid rgb(255 255 255 / 0.2); background: #0a0c12; }
.seven-screen p { display: flex; align-items: center; gap: 0.8rem; min-height: 2.9rem; padding-inline: 0.9rem; font-weight: 700; }
.seven-screen small { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--soft); font-size: 0.95rem; font-weight: 500; }
.seven-screen [data-on] { transition: opacity 0.4s; }
.seven-screen [data-on="false"] { opacity: 0; }
.seven-top span { padding: 0.1rem 0.6rem; border: 1px solid var(--gold); color: var(--gold); }
.seven-foot { justify-content: space-between; border-top: 1px solid rgb(255 255 255 / 0.14); }
.seven-foot span:first-child { color: var(--gold); }
.seven svg { display: block; width: 100%; height: clamp(12rem, 34svh, 24rem); }
.seven-dots { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-top: 0.8rem; }
.seven-dots li { height: 4px; background: rgb(255 255 255 / 0.18); }
.seven-dots li[data-on="true"] { background: var(--gold); }
.seven-say { min-height: 6.4rem; margin-top: 0.8rem; line-height: 1.35; }
.seven-say b { display: block; font-size: 1.35rem; }
.seven-say span { color: var(--soft); font-size: 1.1rem; }
.seven .hold { margin-top: 0; }
@media (min-width: 900px) { .seven-say { min-height: 4.4rem; } }

.clock-zone { margin-block: 1rem 0.5rem; color: var(--gold); font-weight: 650; }
.clock .evening { margin-block: 0.4rem 0.8rem; }

.scale svg { display: block; width: 100%; max-height: 46svh; font-size: 34px; font-weight: 800; }
.scale .say { margin-top: 0; }
.scale-names { display: flex; justify-content: space-between; gap: 1rem; margin-block: 0.7rem 1rem; font-weight: 600; line-height: 1.3; }
.scale-names li:nth-child(1) b { color: var(--up); }
.scale-names li:nth-child(2) { text-align: right; }
.scale-names li:nth-child(2) b { color: var(--gold); }

.early dl { margin-bottom: 1.5rem; padding: 0.4rem 1.2rem; border: 1px solid rgb(255 255 255 / 0.2); font-weight: 650; }
.early dl div { display: flex; align-items: baseline; justify-content: space-between; padding-block: 0.8rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); }
.early dl div:last-child { border: 0; }
.early dd { font-size: 1.5rem; }
.early dl div:last-child dd { color: var(--down-text); font-family: var(--font-display); font-size: clamp(3rem, 2.2rem + 3vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
@media (min-width: 1024px) { .early { display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; } }

.tick { display: grid; gap: 0.55rem; margin-top: 1rem; font-weight: 600; }
.tick li { padding-left: 2rem; text-indent: -2rem; line-height: 1.35; }
.tick li::before { content: ""; display: inline-block; width: 1.05rem; height: 1.05rem; margin-right: 0.95rem; border: 2px solid var(--gold); vertical-align: -0.12em; }
.tick li:last-child { margin-top: 0.5rem; padding-top: 0.9rem; border-top: 1px solid rgb(255 255 255 / 0.16); }

.cliff-june { display: block; height: 17rem; margin: 5rem auto 0; }
.cliff .cliff-june + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-june { position: absolute; right: 16vw; height: 34rem; margin: 5rem 0 0; } .cliff .cliff-june + .shell { padding-top: clamp(4rem, 12svh, 8rem); } }
`;
export default css;
