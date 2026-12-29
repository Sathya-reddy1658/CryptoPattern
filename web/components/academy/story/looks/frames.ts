/** Styles of lesson 9. */
const css = `
.zoom::after { display: none; }
.zoom-mid svg { display: block; width: 100%; height: clamp(11rem, 34svh, 23rem); }
.zoom .sums { margin-block: 0.5rem 0.6rem; }
.zoom .needs-hand { width: 100%; }
.zoom[data-stage="asked"] .zoom-mid svg { height: clamp(8rem, 22svh, 15rem); }
.zoom .pull { width: min(100%, 44rem); margin-inline: auto; text-align: left; }
.zoom .hold { margin-top: 0.8rem; }
@media (scripting: enabled) { .zoom[data-stage="wait"] .open-then { display: none; } }

.cost svg { display: block; width: 100%; max-height: 42svh; font-size: 26px; font-weight: 750; }
.cost .picks { margin-bottom: 0.4rem; }
.cost-body { transform-origin: 0 330px; transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1); }
.next-set { max-width: 44ch; margin-bottom: 1.2rem; font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }
.bill { margin-top: 4rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); }
.bill-bar { height: clamp(4rem, 12svh, 7rem); margin-bottom: 1.2rem; border: 1.5px solid var(--gold); background: linear-gradient(90deg, rgb(255 197 61 / 0.1), rgb(255 197 61 / 0.38)); }
.bill-bar i { display: block; height: 100%; background: linear-gradient(90deg, #5c1526, #b22f4b); transform-origin: 0 50%; }

.named { min-height: 7rem; margin-block: 1.2rem 0.6rem; line-height: 1.35; }
.named b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(3rem, 2.1rem + 3.6vw, 6rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.named span { display: block; margin-top: 0.3rem; font-size: 1.2rem; font-weight: 600; }
.yourday-name { margin-bottom: 2.4rem; color: var(--soft); }
.yourday-line { position: relative; display: flex; justify-content: space-between; height: 4.6rem; padding-top: 2.6rem; color: var(--soft); }
.yourday-night { position: absolute; inset: 0.9rem 0 auto; height: 5px; background: linear-gradient(90deg, #2a3154, #2a3154 20%, #e8c26a 32%, #f6f1e8 50%, #e8c26a 70%, #2a3154 84%); }
.yourday-line b { position: absolute; top: -1.3rem; color: var(--gold); transform: translateX(-50%); }
.yourday-line b::after { content: ""; display: block; width: 4px; height: 1.5rem; margin: 0.1rem auto 0; background: var(--gold); }

.more ol { display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.6rem; }
.more li { padding: 0.6rem 0.7rem; border: 1px solid rgb(255 255 255 / 0.14); }
.more li p { display: flex; justify-content: space-between; min-height: 1.6em; font-weight: 700; }
.more li b { color: var(--down-text); }
.more li:not([data-on="true"]) { opacity: 0.35; }
.more li[data-yes="true"][data-on="true"] { border-color: var(--gold); background: rgb(255 197 61 / 0.1); }
.more li[data-yes="true"] b { color: var(--gold); }
.more svg { display: block; width: 100%; max-height: 16svh; }
@media (min-width: 900px) { .more ol { grid-template-columns: repeat(3, 1fr); } }

.nerves svg { display: block; width: 100%; height: clamp(13rem, 38svh, 26rem); }

.paper { margin-block: 1rem; }
.paper div { display: flex; align-items: baseline; justify-content: space-between; padding-block: 0.6rem; border-bottom: 1px solid rgb(255 255 255 / 0.2); }
.paper dd { color: var(--gold); font-family: var(--font-display); font-size: 2.6rem; font-weight: 900; font-stretch: 66%; line-height: 1; }
.task-look s { margin-left: 0.6rem; color: var(--down-text); font-weight: 700; }

.cliff-empty { display: block; width: 100%; height: clamp(16rem, 42svh, 26rem); padding-top: 5rem; }
.cliff .cliff-empty + .shell { padding-top: 1.5rem; }
`;
export default css;
