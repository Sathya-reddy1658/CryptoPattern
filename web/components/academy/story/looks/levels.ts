/** Styles of lesson 11. */
const css = `
.aim::after { display: none; }
.aim-chart { position: relative; }
.aim-chart svg { display: block; width: 100%; height: clamp(10.5rem, 30svh, 24rem); }
.aim-chart > b { position: absolute; right: 0; color: var(--gold); transform: translateY(-115%); text-shadow: 0 0 5px #07080d, 0 0 5px #07080d; }
.aim .needs-hand:not(button) { width: min(100%, 44rem); }
.aim .pull { text-align: left; }
.aim .hold { margin-top: 0.8rem; }
@media (scripting: enabled) { .aim:not([data-stage="asked"]) .open-then { display: none; } }

.thick svg, .boxes svg, .flip svg, .fakeout svg { display: block; width: 100%; height: clamp(12rem, 38svh, 26rem); margin-bottom: 0.8rem; }
.thick .verdict, .boxes .verdict { min-height: 3.2rem; }
.thick .verdict small { display: block; margin-top: 0.4rem; color: var(--soft); font-size: 1rem; }
.lined { position: relative; }
.lined span { position: absolute; padding-top: 0.25rem; font-size: 0.95rem; font-weight: 750; text-shadow: 0 0 5px #07080d, 0 0 5px #07080d; }
.lined .above { padding: 0; transform: translateY(-120%); }

.people svg { display: block; width: 100%; max-height: 34svh; font-size: 24px; font-weight: 750; }
.people .people-now { font-size: 30px; }
.people-two { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7rem; margin-bottom: 1rem; }
.people-two p { min-height: 8.4rem; padding: 0.8rem; border-left: 3px solid #3a4056; background: #12141e; font-size: 1.05rem; font-weight: 650; line-height: 1.35; }
.people-two p[data-acts="true"] { border-color: var(--gold); background: rgb(255 197 61 / 0.14); }
.people-two small { display: block; margin-bottom: 0.3rem; color: var(--soft); font-size: 0.9rem; font-weight: 500; }

.cover { display: block; width: 100%; max-width: 26rem; margin-block: 1rem; }

.friends { padding-top: 5rem; }
.friends p { display: flex; justify-content: space-around; font-family: var(--font-display); font-size: clamp(1.6rem, 1.1rem + 2vw, 3rem); font-weight: 900; font-stretch: 66%; }
.friends b:nth-child(1) { color: var(--up); }
.friends b:nth-child(2) { color: var(--down-text); }
.friends svg { display: block; width: 100%; height: 12rem; margin-top: 1rem; }
.cliff .friends + .shell { padding-top: 1.5rem; }
`;
export default css;
