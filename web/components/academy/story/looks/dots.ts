/** Styles of lesson 14. */
const css = `
.top::after { display: none; }
@media (scripting: enabled) { .top[data-stage="wait"] .open-then { display: none; } }
.top-count { min-height: 2.4rem; font-weight: 600; }
.top-count b { font-family: var(--font-display); font-size: 1.9rem; font-weight: 900; font-stretch: 66%; }
.top[data-stage="asked"] .top-count { display: none; }

.shape .verdict, .shift .verdict { min-height: 5.8rem; }
@media (max-width: 599px) { .shape .plot { height: 26svh; } }

.cliff-plot { padding-top: 5rem; }
.cliff .cliff-plot + .shell { padding-top: 1rem; }
`;
export default css;
