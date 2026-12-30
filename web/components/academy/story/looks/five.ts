/** Styles of lesson 27. */
const css = `
.spreadit .sums { justify-content: center; margin-bottom: 0.4rem; text-align: center; }
.stacks { display: grid; grid-template-columns: repeat(5, 1fr); gap: clamp(0.4rem, 2vw, 2rem); max-width: 60rem; margin-inline: auto; }
.stack { height: clamp(6rem, 20svh, 16rem); background: repeating-linear-gradient(to top, var(--gold) 0 2px, transparent 2px 6px); }
.stack i { display: block; height: 100%; background: rgb(7 8 13 / 0.9); border-bottom: 1px solid var(--down); transform-origin: 50% 0; transition: transform 0.4s; }
.stacks > [data-on="false"] { opacity: 0.45; }
.stacks > [data-on="false"] i { border-color: transparent; }
.stacks p { margin-top: 0.4rem; font-size: clamp(0.78rem, 0.7rem + 0.4vw, 1.05rem); font-weight: 650; }
.stacks b { display: block; min-height: 1.3em; color: var(--down-text); }

.baddays svg, .strings svg, .onelimit svg, .fourlooks svg, .whathelps svg { display: block; width: 100%; max-height: 34svh; margin-block: 0.4rem 0.8rem; }
.knot { transition: transform 0.3s; }
.falls { display: grid; gap: 0.7rem; min-height: 15rem; align-content: start; margin-block: 0.4rem 1rem; }
.falls dt { font-weight: 650; }
.falls dd { display: flex; align-items: center; gap: 0.8rem; }
.falls i { flex: 1; height: 0.9rem; border-right: 3px solid var(--down); background: color-mix(in srgb, var(--down) 35%, transparent); transform-origin: 0 50%; transition: transform 0.3s; }
.falls b { min-width: 4.2rem; text-align: right; }
@media (min-width: 1024px) { .thatday > .falls { grid-area: 1 / 2 / span 8; align-self: start; } .falls i { height: 1.8rem; } }
.onelimit .pull + .pull { margin-top: 1.2rem; }
.monster { display: block; width: min(100%, 34rem); margin-inline: auto; }
`;
export default css;
