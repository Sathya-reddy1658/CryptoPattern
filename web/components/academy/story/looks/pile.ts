/** Styles of lesson 24. */
const css = `
.cold.yourstop .plot { height: clamp(8rem, 23svh, 21rem); }
.sellers svg, .threesteps svg, .opencandle svg { display: block; width: 100%; max-height: 34svh; margin-block: 0.4rem 0.8rem; }
.sweep-sum { max-width: 44rem; margin-top: 3rem; }
.sweep-sum figcaption { font-size: 1.25rem; font-weight: 700; }
.sweep-sum dl { margin-top: 0.8rem; border-top: 1px solid #3a4056; }
.sweep-sum dl div { display: flex; justify-content: space-between; gap: 1rem; padding-block: 0.6rem; border-bottom: 1px solid #2a2f42; }
.sweep-sum dd { font-weight: 750; white-space: nowrap; }
.sweep-sum dl div:last-child dd { color: var(--gold); }
@media (max-width: 599px) { .fourpiles .plot, .movestop .plot { height: 27svh; } .opencandle svg { max-height: 25svh; } }
`;
export default css;
