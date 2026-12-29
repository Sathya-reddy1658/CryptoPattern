/** Styles of lesson 13. */
const css = `
.hope::after { display: none; }
@media (scripting: enabled) { .hope[data-stage="wait"] .open-then { display: none; } }
.hope-found { min-height: 1.6rem; color: var(--gold); font-weight: 650; }
.hope .needs-hand { width: min(100%, 44rem); }
.hope .pull { text-align: left; }
.hope[data-stage="asked"] .needs-hand { display: none; }

.third .verdict, .after .verdict { min-height: 5.6rem; }
.day-dip { margin-bottom: 0.6rem; font-weight: 600; }
.cheat-say { min-height: 3.4rem; margin-block: 1rem 0.4rem; font-size: 1.15rem; font-weight: 650; line-height: 1.35; }

.task-line { display: block; width: 100%; max-width: 26rem; margin-block: 1rem; }
.cliff-plot { padding-top: 5rem; }
.cliff .cliff-plot + .shell { padding-top: 1rem; }
`;
export default css;
