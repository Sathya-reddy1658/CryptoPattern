/** Styles of the leverage lesson. */
const css = `
.day { --pain: 0; background: radial-gradient(70% 60% at 80% 40%, rgb(227 76 102 / calc(var(--pain) * 0.34)), transparent 75%), #07080d; }
.day-chart { position: absolute; inset: clamp(14rem, 38svh, 20rem) 0 19.75rem; }
.day-chart svg, .after-chart svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.day-wall { opacity: 0; transition: opacity 0.4s; }
.day:is([data-stage="bought"], [data-stage="asked"]) .day-wall { opacity: 1; }
.day-dot { position: absolute; z-index: 1; padding: 0.15rem 0.5rem; background: #f6f1e8; color: #0a0b10; font-size: 1.05rem; font-weight: 800; transform: translate(0.9rem, -50%); }
:is(.day-in, .day-out) { position: absolute; left: 1.25rem; font-size: 1rem; font-weight: 700; text-shadow: 0 0 6px #07080d, 0 0 6px #07080d; }
.day-in { color: var(--gold); transform: translateY(-1.7rem); }
.day-out { color: var(--down-text); transform: translateY(-1.7rem); }
.day::after { height: 17rem; background: linear-gradient(transparent, #07080d 30%); }
.day .open-cash b { color: color-mix(in oklab, #f6f1e8, var(--down-text) calc(var(--pain) * 100%)); }
.day[data-stage="run"] .open-cash b { font-size: clamp(4.4rem, 2.8rem + 6vw, 9rem); }
.day-clock { color: var(--gold); font-size: 1.5rem; font-weight: 700; }
.day .open-ask { font-size: clamp(2.7rem, 1.6rem + 4.4vw, 6rem); }
@media (scripting: none) { .day { min-height: max(100svh, 58rem); } .day-chart { top: 27rem; } }
@media (scripting: enabled) {
  .day[data-stage="bought"] .open-ask { visibility: hidden; }
  .day:is([data-stage="bought"], [data-stage="asked"]) .open-later { animation: say 0.5s both; }
  .day[data-stage="asked"] .open-ask { animation-delay: 0s; }
}
@media (min-width: 1024px) { .day-chart { inset: 30svh 0 16.5rem 0; } .day::after { width: 100%; } }

.lever { padding-top: 1rem; }
.lever-head { font-family: var(--font-display); font-size: clamp(2.2rem, 1.5rem + 2.7vw, 4.2rem); font-weight: 900; font-stretch: 66%; line-height: 0.95; }
.lever-sums { display: flex; justify-content: space-between; gap: 1rem; margin-top: 1.4rem; font-weight: 600; line-height: 1.3; }
.lever-sums p + p { text-align: right; }
.lever-sums b, .after-two b, .stopper-says b { display: block; font-family: var(--font-display); font-size: clamp(2.7rem, 1.9rem + 3.6vw, 5.4rem); font-weight: 900; font-stretch: 66%; line-height: 0.95; }
.lever svg { display: block; width: 100%; max-height: 46svh; margin-block: 0.6rem; }
.lever-left { font-size: 1.15rem; font-weight: 600; }
.lever-left b { font-size: 1.5rem; }
.pull { display: block; margin-top: 0.8rem; font-weight: 650; }
.pull span { color: var(--gold); }
.pull b { margin-left: 0.3rem; font-size: 1.3rem; }
.scene figcaption { margin-top: 1.4rem; }
.picks { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.picks button { min-height: 2.9rem; padding: 0.3rem 0.9rem; border: 1px solid rgb(255 255 255 / 0.28); font-size: 1.1rem; font-weight: 700; }
.picks button[aria-pressed="true"] { border-color: var(--gold); background: var(--gold); color: #1a0f00; }
.picks small { display: block; font-size: 0.9375rem; font-weight: 600; line-height: 1.1; }
.dial .picks { display: grid; grid-template-columns: repeat(5, 1fr); margin-top: 0.6rem; }
.dial .picks button { padding-inline: 0.2rem; }
.picks-words button { font-size: 1rem; font-weight: 600; }

.dial-tank { position: relative; height: min(58svh, 36rem); overflow: hidden; border-block: 1px solid rgb(255 255 255 / 0.1); background: radial-gradient(80% 60% at 70% 20%, rgb(227 76 102 / calc(0.06 + var(--heat) * 0.45)), transparent 75%), #0a0508; }
.dial-chart { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.8; }
.dial-tide { position: absolute; inset: 26% 0 auto; height: 100%; background: linear-gradient(rgb(227 50 84 / 0.8), rgb(110 8 34 / 0.92) 60%); box-shadow: 0 0 80px rgb(227 60 90 / 0.55); transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1); }

.dial-wave { position: absolute; inset: auto 0 100% -480px; height: 14px; margin-bottom: -1px; background: rgb(227 50 84 / 0.8); mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='14' preserveAspectRatio='none'%3E%3Cpath d='M0 7C80-2 160-2 240 7S400 16 480 7V14H0z'/%3E%3C/svg%3E") 0 0 / 480px 14px repeat-x; animation: dial-wave 7s linear infinite; }
.dial-wave-2 { margin-bottom: 4px; opacity: 0.4; animation-duration: 11s; animation-direction: reverse; }
@keyframes dial-wave { to { transform: translateX(480px); } }
.dial-cracks { position: absolute; inset: 0; mask: linear-gradient(90deg, #000 55%, rgb(0 0 0 / 0.25) 75%); width: 100%; height: 100%; fill: none; stroke: #fff; stroke-width: 1.5; pointer-events: none; }
.dial-price { position: absolute; inset: auto 0 74%; padding: 0 1.25rem 0.2rem; border-bottom: 2px solid var(--gold); color: var(--gold); font-weight: 700; text-align: right; }
.dial-red { position: absolute; right: 1.25rem; bottom: 1.1rem; max-width: 9.5rem; font-weight: 700; line-height: 1.25; text-align: right; text-shadow: 0 0 4px #5c0a22, 0 0 4px #5c0a22, 0 0 8px #5c0a22, 0 0 8px #5c0a22; }
.dial-big { position: absolute; inset: auto 0 0.6rem; margin-inline: auto; }
.dial-big b { font-family: var(--font-display); font-size: clamp(8rem, 5rem + 14vw, 19rem); font-weight: 900; font-stretch: 70%; line-height: 0.78; text-shadow: 0 0 2rem rgb(10 5 8 / 0.7); }
.dial-hand { padding-top: 1.2rem; }
.dial-says { font-size: clamp(1.5rem, 1.2rem + 1.4vw, 2.4rem); font-weight: 800; line-height: 1.15; }

.days canvas { display: block; width: 100%; height: clamp(15rem, 44svh, 26rem); margin-block: 0.9rem; }
.days-says { min-height: 7.4rem; margin-top: 1rem; font-size: 1.15rem; font-weight: 600; line-height: 1.25; }
.days-says b { color: var(--down-text); font-family: var(--font-display); font-size: clamp(4.4rem, 2.8rem + 6vw, 9rem); font-weight: 900; font-stretch: 66%; line-height: 0.85; }
.days-says strong { display: block; font-size: clamp(1.4rem, 1.2rem + 1vw, 2rem); font-weight: 800; }
.days-note { margin-top: 0.8rem; color: var(--soft); line-height: 1.4; }

.after-chart { position: relative; height: clamp(14rem, 40svh, 26rem); margin-right: 5.4rem; border-block: 1px solid rgb(255 255 255 / 0.1); }
.after-two { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
.after-two p { padding-top: 0.7rem; border-top: 2px solid var(--up); font-weight: 600; line-height: 1.25; }
.after-two p:first-child { border-color: var(--down); }
.after-two p:first-child b { color: var(--down-text); }
.after-two small { color: var(--soft); font-size: 1rem; }
.after figcaption { transition: opacity 0.5s; }
@media (scripting: enabled) { .after[data-done="false"] figcaption { opacity: 0; } }

.lever svg { max-height: 34svh; }
.shadow { display: grid; gap: 1.2rem 4rem; }
.shadow svg { width: 100%; max-height: 46svh; }
.shadow dl > div { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-block: 0.5rem; border-bottom: 1px solid rgb(255 255 255 / 0.12); font-weight: 600; }
.shadow dt::before { content: ""; display: inline-block; width: 0.85rem; height: 0.85rem; margin-right: 0.6rem; background: #ece7dc; }
.shadow [data-ink="trade"] dt::before { border: 1.5px solid var(--gold); background: none; }
.shadow [data-ink="cost"] dt::before { background: var(--down); }
.shadow dd { font-size: 1.45rem; font-weight: 800; }
.shadow [data-ink="cost"] dd, .shadow-share { color: var(--down-text); }
.shadow-share { margin-top: 0.8rem; font-size: 1.2rem; font-weight: 700; }

.stopper { display: grid; gap: 1.2rem 4rem; }
.stopper-box { position: relative; height: clamp(17rem, 44svh, 26rem); overflow: hidden; border-block: 1px solid rgb(255 255 255 / 0.12); background: #0a0b10; }
.stopper-red { position: absolute; inset: 60% 0 0; background: linear-gradient(rgb(227 60 90 / 0.5), rgb(110 8 34 / 0.6)); }
.stopper-box p { position: absolute; left: 0; right: 0; padding: 0.35rem 0.9rem; border-top: 2px solid; font-weight: 700; }
.stopper-box [data-ink="in"] { color: var(--gold); }
.stopper-box [data-ink="wall"] { border-color: var(--down); }
.stopper-line { position: absolute; z-index: 1; right: 0.8rem; padding: 0.45rem 0.9rem; border: 2px solid #f6f1e8; background: #0a0b10; font-size: 1.15rem; cursor: grab; touch-action: none; user-select: none; transform: translateY(-50%); }
.stopper-line::before { content: ""; position: absolute; right: 100%; top: 50%; width: 200vw; border-top: 2px solid #f6f1e8; }
.stopper-says { min-height: 8.4rem; font-size: 1.2rem; font-weight: 650; line-height: 1.3; }
.stopper-says b { margin-top: 0.4rem; color: var(--gold); }
.stopper[data-works="false"] .stopper-says b { color: var(--down-text); }
@media (min-width: 1024px) {
  .shadow, .stopper { grid-template-columns: 1fr 1fr; align-items: center; }
  :is(.shadow, .stopper) figcaption { grid-column: 1 / -1; }
}

.oneday { display: grid; grid-template-columns: 9rem 1fr; gap: 0.4rem 1.2rem; align-items: center; margin-top: 1rem; }
.oneday svg { width: 100%; }
.oneday li { padding-block: 0.45rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); font-weight: 650; }
.oneday li b { float: right; font-size: 1.3rem; }
.oneday li i { display: block; clear: both; height: 0.4rem; margin-top: 0.3rem; background: var(--down); }
.oneday ul p { color: var(--soft); }
.cliff-stop { position: relative; height: 19rem; }
.cliff-stop svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.cliff-stop p { position: absolute; right: 1.25rem; font-weight: 750; }
.cliff .cliff-stop + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-stop { position: absolute; z-index: -1; inset: 0 0 auto 48%; height: min(100%, 36rem); } .cliff .cliff-stop + .shell { padding-block: clamp(4rem, 12svh, 8rem); } .cliff-stop + .shell .cliff-set { max-width: 34rem; } }
`;
export default css;
