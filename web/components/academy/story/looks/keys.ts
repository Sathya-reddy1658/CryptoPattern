/** Styles of lesson 3. */
const css = `
.case { background: radial-gradient(60% 45% at 50% 50%, rgb(227 76 102 / 0.05), transparent 75%), #07080d; }
.case:not([data-stage="wait"]) { background: radial-gradient(70% 55% at 50% 55%, rgb(227 76 102 / 0.2), transparent 75%), #07080d; }
.case::after { display: none; }
.case-app { position: relative; z-index: 1; width: min(calc(100% - 2.5rem), 27rem); margin: 1.4rem auto; padding: 1.5rem; border: 1px solid rgb(255 255 255 / 0.2); background: #0b0d14; font-weight: 600; }
.case-app > p:first-child { margin-bottom: 1rem; color: var(--soft); }
.case-app b { display: block; font-family: var(--font-display); font-size: clamp(4.2rem, 3rem + 4vw, 7rem); font-weight: 900; font-stretch: 66%; line-height: 0.95; }
.case-take { width: 100%; min-height: 3.8rem; margin-top: 1.3rem; background: var(--fire); color: #1a0800; font-size: 1.2rem; font-weight: 750; }
.case-take:disabled { background: #1b1e29; color: #a5a9b8; }
.case-day { margin-top: 1rem; color: var(--down-text); font-size: 1.6rem; font-weight: 800; }
.case .open-ask { max-width: 12em; font-size: clamp(2.7rem, 1.6rem + 4.2vw, 5.8rem); }
@media (scripting: enabled) {
  .case[data-stage="wait"] .case-day { visibility: hidden; }
  .case:not([data-stage="asked"]) .open-ask { visibility: hidden; }
  .case:not([data-stage="asked"]) .open-then { display: none; }
  .case[data-stage="asked"] .open-ask { animation-delay: 0s; }
}

.fail-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.fail-two > div { padding: 0.9rem 0 1.1rem; border-top: 2px solid rgb(255 255 255 / 0.25); transition: border-color 0.4s; line-height: 1.3; }
.fail-two svg { width: min(100%, 11rem); margin-bottom: 0.8rem; fill: none; stroke: #f6f1e8; stroke-width: 2.2; transition: opacity 0.5s, stroke 0.5s; }
.fail-two h3 { font-size: 1.25rem; font-weight: 800; }
.fail-two b { display: block; min-height: 2.6em; margin-top: 0.5rem; font-size: 1.15rem; }
.fail-two :is([data-state="stuck"], [data-state="gone"]) { border-color: var(--down); }
.fail-two :is([data-state="stuck"], [data-state="gone"]) b { color: var(--down-text); }
.fail-two :is([data-state="stuck"], [data-state="gone"]) svg { opacity: 0.35; stroke: var(--down-text); }
.fail-two [data-state="ok"] { border-color: var(--up); }
.fail-two [data-state="ok"] b { color: var(--up); }
.fail-which { margin-block: 0.4rem 0.6rem; color: var(--gold); font-weight: 650; }

.parted-bar { height: clamp(4.5rem, 14svh, 8rem); border: 1.5px solid var(--gold); background: linear-gradient(90deg, rgb(255 197 61 / 0.12), rgb(255 197 61 / 0.4)); }
.parted-bar i { display: block; height: 100%; background: linear-gradient(90deg, #5c1526, #b22f4b); transform-origin: 0 50%; }

.seed ol { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; counter-reset: s; }
.seed li { position: relative; padding: 0.75rem 0.5rem 0.75rem 1.9rem; border: 1px solid rgb(255 255 255 / 0.18); font-size: 1.05rem; font-weight: 700; counter-increment: s; color: #fff; }
.seed li::before { content: counter(s); position: absolute; left: 0.55rem; color: var(--soft); font-weight: 500; }
.seed li::after { content: ""; position: absolute; inset: 0.55rem 0.5rem 0.55rem 1.8rem; background: #23273a; }
.seed li[data-shown="true"] { border-color: var(--down); background: rgb(227 76 102 / 0.16); }
.seed li[data-shown="true"]::after { display: none; }
.seed-gone { color: var(--down-text); min-height: 4rem; }
@media (min-width: 800px) { .seed ol { grid-template-columns: repeat(6, 1fr); } .seed li { padding-block: 1.2rem; } }

.locks li { display: grid; grid-template-columns: 3.2rem 1fr; gap: 1.1rem; align-items: center; padding-block: 0.9rem; border-bottom: 1px solid rgb(255 255 255 / 0.12); }
.locks svg { fill: none; stroke: #f6f1e8; stroke-opacity: 0.5; stroke-width: 3; overflow: visible; }
.locks .lock-bow { transform: translateY(-9px) rotate(-14deg); transform-origin: 44px 30px; transition: transform 0.3s; }
.locks b { display: block; font-size: 1.2rem; line-height: 1.25; }
.locks span { color: var(--soft); line-height: 1.35; }
.locks li[data-shut="true"] svg { stroke: var(--gold); stroke-opacity: 1; }
.locks li[data-shut="true"] .lock-bow { transform: none; }

.send-names { display: flex; justify-content: space-between; font-weight: 700; }
.send-names p + p { text-align: right; }
.send-names b { display: block; color: var(--gold); }
.send svg { display: block; width: 100%; max-height: 40svh; }
.send-coin { transition: transform 1.3s cubic-bezier(0.5, 0, 0.3, 1), opacity 0.8s 0.9s; }
.send[data-gone="A"] .send-coin { opacity: 0; }
.send .say { min-height: 3.4rem; margin-block: 0.2rem 0.8rem; }
.send[data-gone="A"] .say { color: var(--down-text); }
.send[data-gone="B"] .say { color: var(--up); }
.fee { margin-top: 4rem; padding-top: 1.6rem; border-top: 1px solid rgb(255 255 255 / 0.14); }
.fee-set { max-width: 44ch; font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem); line-height: 1.38; }

.stamp > div { display: grid; gap: 0.6rem; font-family: var(--font-display); font-weight: 900; font-stretch: 70%; line-height: 1; }
.stamp p { width: fit-content; padding: 1rem 1.3rem; border: 3px solid var(--gold); color: var(--gold); font-size: clamp(1.7rem, 1.2rem + 2vw, 3rem); }
.stamp s { font-size: clamp(3rem, 2rem + 5vw, 6.5rem); color: #6d7284; text-decoration-color: var(--down); text-decoration-thickness: 0.09em; }

.path { display: flex; flex-wrap: wrap; gap: 0.5rem 0; margin-top: 1rem; }
.path li { font-weight: 700; }
.path li + li::before { content: "→"; margin-inline: 0.5rem; color: var(--gold); }
.path li:last-child { color: var(--gold); }
.path-sum { margin-top: 1.4rem; padding-top: 1rem; border-top: 1px solid var(--gold); font-weight: 650; }
.path-sum b { display: block; font-size: 2.2rem; }
.path-sum small { color: var(--soft); font-size: 1rem; }

.cliff-flat { display: flex; align-items: center; gap: 1rem; padding: 8rem 1.25rem 1rem; font-family: var(--font-display); font-stretch: 66%; }
.cliff-flat b { font-size: clamp(2.6rem, 1.8rem + 2.6vw, 4.4rem); font-weight: 900; line-height: 1; }
.cliff-flat b + i + b { color: var(--down-text); }
.cliff-flat i { flex: 1; border-top: 3px solid var(--gold); }
.cliff .cliff-flat + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-flat { padding-inline: max(2rem, calc(50vw - 40rem)); } }
`;
export default css;
