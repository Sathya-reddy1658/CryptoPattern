/** Styles of lesson 32. */
const css = `
.thirty-days { display: block; width: 100%; max-width: 52rem; max-height: 34svh; margin-inline: auto; }
.day-say { min-height: 2.6em; margin-top: 0.6rem; font-size: clamp(1.1rem, 1rem + 0.6vw, 1.6rem); font-weight: 700; line-height: 1.3; text-align: center; }
.tenlate svg, .onplan svg, .whopassed svg, .smallsteps svg, .finished svg { display: block; width: 100%; max-height: 32svh; margin-block: 0.4rem 0.8rem; }
.finished ul { display: flex; flex-wrap: wrap; gap: 0.5rem 1.4rem; margin-block: 0.6rem 1.2rem; padding: 0; font-size: clamp(1.1rem, 1rem + 0.5vw, 1.4rem); font-weight: 700; list-style: none; }
.tenlate .verdict, .smallsteps .verdict, .threeparts .verdict { min-height: 8rem; }
`;
export default css;
