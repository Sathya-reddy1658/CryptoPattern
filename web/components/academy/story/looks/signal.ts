/** Styles of lesson 20. */
const css = `
.buzz { width: min(100%, 30rem); margin: 0 auto 0.8rem; padding: 0.8rem 1rem; border: 1px solid #3a4056; border-left: 3px solid var(--gold); background: #11131c; text-align: left; }
.buzz p { display: flex; justify-content: space-between; font-weight: 700; }
.buzz p span { color: var(--soft); font-weight: 500; }
.buzz dl { display: flex; justify-content: space-between; gap: 1rem; margin-top: 0.5rem; }
.buzz dt { color: var(--soft); font-size: 0.85rem; }
.buzz dd { font-weight: 750; }
.clock .sums { justify-content: center; margin-bottom: 0; text-align: center; }
.cold.clock .plot { height: clamp(4rem, 12svh, 14rem); }
.placeall .verdict .num { white-space: nowrap; }

.road-say { min-height: 3.2rem; margin-top: 0.6rem; font-size: 1.1rem; font-weight: 650; line-height: 1.35; }
.tworoads svg { display: block; width: 100%; max-height: 32svh; margin-block: 0.4rem 0.8rem; font-size: 20px; font-weight: 750; }
.tonight .plot, .fiveroads .plot { height: 26svh; }
@media (min-width: 1000px) { .tonight .plot, .fiveroads .plot { height: 48svh; } }

.howmuch, .placeall, .oneline { max-width: 44rem; }
.howmuch .picks { margin-block: 1.2rem; }
.loss-bars { display: grid; gap: 0.4rem; margin-block: 0.6rem 1rem; }
.loss-bars i { display: block; height: 1.1rem; border-right: 3px solid #8b90a5; background: rgb(139 144 165 / 0.25); transform-origin: 0 50%; transition: transform 0.3s; }
.loss-bars i + i { border-color: var(--down); background: color-mix(in srgb, var(--down) 35%, transparent); }

.ticket { display: grid; margin-bottom: 1.2rem; border-top: 1px solid #3a4056; }
.ticket li { display: flex; justify-content: space-between; gap: 1rem; padding-block: 0.8rem; border-bottom: 1px solid #3a4056; color: var(--soft); font-weight: 650; }
.ticket li[data-on="true"] { color: inherit; }
.ticket li[data-on="true"] span { color: var(--gold); }
.placeall .verdict { min-height: 7.4rem; }

.paper { min-height: 7rem; margin-block: 1.2rem; padding: 1.2rem; border: 1px solid rgb(255 197 61 / 0.6); background: rgb(255 197 61 / 0.06); font-size: 1.25rem; font-weight: 650; line-height: 1.45; }
.paper span { color: var(--soft); font-weight: 500; }
.five-min { display: grid; gap: 0.5rem; margin-top: 0.8rem; padding-left: 1.4rem; font-weight: 650; list-style: decimal; }
`;
export default css;
