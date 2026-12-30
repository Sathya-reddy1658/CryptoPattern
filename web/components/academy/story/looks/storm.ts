/** Styles of lesson 28. */
const css = `
.fourhours .sums { justify-content: center; margin-bottom: 0; text-align: center; }
.cold.fourhours .plot { height: clamp(8rem, 24svh, 21rem); }
.daybefore svg, .sixcandles svg, .firstbuyer svg, .fourpeople svg, .evening svg, .twotraps > svg { display: block; width: 100%; max-height: 34svh; margin-block: 0.4rem 0.8rem; }
.fourpeople .verdict { min-height: 7rem; }
.fourpeople .verdict b { font-size: clamp(2rem, 1.6rem + 2vw, 3.6rem); }
.when { display: grid; gap: 0.6rem; margin-block: 1rem; }
.when div { padding-top: 0.5rem; border-top: 1px solid #3a4056; }
.when dt { color: var(--soft); }
.when dd { color: var(--gold); font-family: var(--font-display); font-size: clamp(2rem, 1.6rem + 1.8vw, 3.4rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
`;
export default css;
