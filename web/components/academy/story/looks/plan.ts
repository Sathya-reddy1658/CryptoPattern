/** Styles of lesson 16. */
const css = `
.sell-sum { text-align: center; }
.sell-sum .sums { justify-content: center; margin-bottom: 0; }
.sellnow .plot { height: clamp(9rem, 25svh, 22rem); }
.inorder .verdict { min-height: 6.6rem; }
.part-say { min-height: 3.2rem; font-weight: 650; line-height: 1.35; }
.left-bar { height: 0.7rem; margin-block: 0.4rem 0.8rem; background: #23273a; }
.left-bar i { display: block; height: 100%; background: var(--gold); transform-origin: 0 50%; transition: transform 0.35s; }
.fourends .picks { display: grid; grid-template-columns: 1fr 1fr; }
.ends-sum { display: flex; flex-wrap: wrap; gap: 0.3rem 1.2rem; min-height: 3.2rem; color: var(--soft); font-weight: 600; }
.habit-say { min-height: 3.6rem; margin-block: 1rem 0.6rem; font-size: 1.1rem; font-weight: 650; line-height: 1.35; }
.habit-head { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; color: var(--soft); }
.habit-row { margin-top: 1rem; }
.habit-row > p { font-weight: 650; }
.habit-row > div { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.habit-row i { display: block; height: clamp(1.8rem, 6svh, 3.4rem); margin-block: 0.3rem; border-right: 3px solid var(--down); background: color-mix(in srgb, var(--down) 35%, transparent); transform-origin: 0 50%; transition: transform 0.35s; }
.habit-row span + span i { border-color: var(--up); background: color-mix(in srgb, var(--up) 30%, transparent); }
.habit-row b { font-family: var(--font-display); font-size: 1.9rem; font-weight: 900; font-stretch: 66%; line-height: 1; }
.five p { display: flex; justify-content: space-between; padding-block: 0.5rem; border-bottom: 1px solid rgb(255 255 255 / 0.2); }
`;
export default css;
