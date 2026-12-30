/** Styles of lesson 17. */
const css = `
.columns { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(1rem, 6vw, 5rem); max-width: 44rem; margin: 1rem auto; }
.column > div { height: clamp(8rem, 25svh, 19rem); background: repeating-linear-gradient(to top, currentColor 0 2px, transparent 2px 6px); }
.column i { display: block; height: 100%; background: rgb(7 8 13 / 0.86); border-bottom: 1px solid #f6f1e8; transform-origin: 50% 0; transition: transform 0.3s; }
.column p { margin-top: 0.6rem; font-weight: 600; }
.column b { display: block; font-family: var(--font-display); font-size: clamp(1.9rem, 1.4rem + 2.4vw, 3.6rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.next-loss { margin-top: 0.6rem; color: var(--soft); font-size: 0.95rem; line-height: 1.35; }
.next-loss b { display: block; font-size: 1.15rem; }
.doubling .columns { margin-inline: 0; }

.formula { margin-bottom: 1.4rem; color: var(--soft); font-weight: 600; }
.thesum { max-width: 44rem; }
.thesum .pull + .pull { margin-top: 1.4rem; }
.sameloss .picks + .picks { margin-top: 0.6rem; }
.sameloss svg, .climbback svg, .toofast svg { display: block; width: 100%; max-height: 32svh; margin-block: 0.4rem 0.8rem; font-size: 22px; font-weight: 750; }
.area { transition: width 0.35s, height 0.35s, y 0.35s; }
.area-say { min-height: 3.2rem; font-weight: 650; line-height: 1.35; }
`;
export default css;
