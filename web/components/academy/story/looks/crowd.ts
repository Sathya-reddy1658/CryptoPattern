/** Styles of lesson 10. */
const css = `
.room::after { display: none; }
.room-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: min(calc(100% - 2.5rem), 66rem); margin: 1.2rem auto; font-weight: 600; line-height: 1.25; }
.room-two svg { display: block; width: 100%; max-height: 36svh; border-bottom: 2px solid rgb(255 255 255 / 0.3); }
.room-two h3 { margin-top: 0.7rem; font-size: 1.2rem; font-weight: 800; }
.room-two p b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(1.9rem, 1.2rem + 3vw, 4.4rem); font-weight: 900; font-stretch: 62%; line-height: 1; }
.room-two div + div p b { color: var(--down-text); }
@media (scripting: enabled) { .room[data-stage="wait"] .open-after { visibility: hidden; } .room[data-stage="wait"] .open-then { display: none; } }
@media (scripting: none) { .room-people { opacity: 1; } }

.kit-one { max-width: 34rem; }
@media (min-width: 1024px) { .kit-one { display: grid; grid-template: auto auto auto 1fr / minmax(0, 27rem) minmax(0, 1fr); column-gap: 5rem; max-width: none; } .kit-one > * { grid-column: 1; } .kit-one > figcaption { grid-area: 1 / 2 / span 4; align-self: center; } }

.habits svg { display: block; width: 100%; max-height: 44svh; }
.vol { transform-origin: 0 360px; transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
.named { min-height: 8rem; margin-bottom: 0.6rem; line-height: 1.35; }
.named b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(2.2rem, 1.7rem + 2.2vw, 4rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.named span { display: block; margin-top: 0.3rem; font-size: 1.15rem; font-weight: 600; }
.habits .picks { display: grid; grid-template-columns: 1fr 1fr; margin-top: 1rem; }
@media (max-width: 599px) { .habits .named { min-height: 6.4rem; } .habits svg { max-height: 27svh; } }

.self svg { display: block; width: 100%; height: clamp(9rem, 28svh, 18rem); }
.next-set { max-width: 44ch; margin-bottom: 1.2rem; font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }
.young { margin-top: 4rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); }
.young svg { display: block; width: 100%; height: clamp(9rem, 26svh, 16rem); margin-bottom: 1rem; }
.young-apps { max-width: 52ch; margin-block: 2.6rem 1.2rem; font-size: 1.15rem; line-height: 1.4; }
.young-two { display: grid; gap: 1rem; max-width: 40rem; font-weight: 650; }
.young-two b { float: right; }
.young-two i { display: block; height: 1rem; margin-top: 0.3rem; background: var(--gold); transform-origin: 0 50%; }

.tallest { display: block; width: 100%; margin-block: 1rem; }
.task-look ul { display: grid; gap: 0.6rem; font-weight: 650; }

.cliff-third { display: block; width: 100%; height: 16rem; margin-top: 5rem; }
.cliff .cliff-third + .shell { padding-top: 1.5rem; }
`;
export default css;
