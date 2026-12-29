/** Styles of lesson 2. */
const css = `
.chat { background: radial-gradient(70% 50% at 50% 55%, rgb(255 197 61 / calc(0.03 + var(--t) * 0.3)), transparent 75%), #07080d; }
.chat::after { display: none; }
.chat-who { margin-bottom: 0.5rem; color: var(--gold); font-weight: 700; }
.bubble { width: fit-content; max-width: 19rem; margin-bottom: 0.5rem; padding: 0.7rem 1.05rem; border-radius: 1.1rem 1.1rem 1.1rem 0.25rem; background: #1b1e29; font-size: clamp(1.3rem, 1.15rem + 0.8vw, 1.8rem); font-weight: 600; line-height: 1.25; text-shadow: none; }
.bubble-you { margin-left: auto; border-radius: 1.1rem 1.1rem 0.25rem 1.1rem; background: var(--gold); color: #1a0f00; }
@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {
  .chat .bubble { animation: say 0.5s 0.25s both; }
  .chat .bubble + .bubble { animation-delay: 1.4s; }
}
.chat-dream { position: relative; z-index: 1; text-align: center; font-weight: 600; font-size: 1.1rem; }
.chat-dream b { display: block; font-family: var(--font-display); font-size: clamp(2.6rem, 2rem + 3vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 0.95; }
.chat-sum { margin-top: 0.8rem; }
.chat-sum b { color: var(--gold); font-size: clamp(3.4rem, 2.2rem + 5vw, 8rem); }
.chat-note { margin-top: 0.5rem; color: var(--soft); font-size: 1rem; }
.chat .open-hand { gap: 0.6rem; }
.chat .pull { width: min(100%, 34rem); }
.chat .open-then { justify-items: center; text-align: center; }
.chat .open-ask { font-size: clamp(2.5rem, 1.6rem + 4vw, 5.5rem); }
@media (scripting: enabled) {
  .chat:not([data-stage="asked"]) .open-then { display: none; }
  .chat[data-stage="asked"] .open-ask { animation-delay: 0.5s; }
}
@media (min-width: 1024px) { .chat .open-words { padding-left: max(1.25rem, 12vw); } }

.boxes ul { display: grid; gap: 0.2rem 3rem; margin-bottom: 1.4rem; }
.boxes li { display: grid; grid-template-columns: 7rem 1fr; gap: 1.2rem; align-items: center; padding-block: 0.8rem; border-bottom: 1px solid rgb(255 255 255 / 0.12); }
.boxes svg { width: 100%; overflow: visible; fill: none; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.boxes h3 { font-size: 1.35rem; font-weight: 800; }
.boxes p { line-height: 1.35; }
.boxes-ruin { color: var(--down-text); font-weight: 600; }
.boxes .thread { stroke: #f6f1e8; stroke-opacity: 0.4; transition: stroke-opacity 0.9s; }
.boxes .node { fill: var(--gold); transition: fill 0.4s; }
.boxes .token { fill: #0b0d14; stroke: var(--gold); transition: transform 0.8s cubic-bezier(0.5, 0, 0.8, 0.4), opacity 0.8s; transform-origin: 62px 76px; }
.boxes .dash { stroke: #fff; stroke-opacity: 0.25; stroke-dasharray: 2 6; }
.boxes .calm { stroke: var(--gold); transition: opacity 0.3s; }
.boxes .bent { stroke: var(--down-text); opacity: 0; transition: opacity 0.5s 0.2s; }
.boxes .spike { stroke: var(--gold); transition: transform 1s, stroke 1s; transform-origin: 62px 104px; }
.boxes[data-broken="true"] .thread { stroke-opacity: 0.12; }
.boxes[data-broken="true"] .node { fill: #2a2e3a; }
.boxes[data-broken="true"] .token { transform: translate(24px, 26px) rotate(38deg); stroke: var(--down-text); opacity: 0.7; }
.boxes[data-broken="true"] .calm { opacity: 0; }
.boxes[data-broken="true"] .bent { opacity: 1; }
.boxes[data-broken="true"] .spike { transform: scaleY(0.08); stroke: var(--down-text); }
@media (scripting: enabled) { .boxes[data-broken="false"] .boxes-ruin, .boxes[data-broken="true"] .boxes-what { display: none; } .boxes li p { min-height: 2.7em; } }
@media (min-width: 800px) { .boxes ul { grid-template-columns: 1fr 1fr; } }

.size-top { display: flex; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; font-weight: 600; line-height: 1.25; }
.size-top p + p { text-align: right; }
.size-top b { display: block; font-family: var(--font-display); font-size: clamp(2.3rem, 1.6rem + 3.4vw, 5rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.size-top p + p b { color: var(--gold); }
.size-top small { color: var(--soft); font-size: 1rem; }
.size svg { display: block; width: min(100%, 52svh); }
.size .size-top b { font-size: clamp(2.05rem, 1.4rem + 2.6vw, 3.9rem); white-space: nowrap; }
@media (min-width: 1024px) {
  .size { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem 4rem; }
  .size svg { grid-area: 1 / 1 / span 3; }
  .size :is(.size-top, .pull, figcaption) { grid-column: 2; }
}

.unlock-both { display: grid; gap: 1.4rem 4rem; }
.unlock-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 4px; width: min(100%, 44svh); }
.unlock-grid i { aspect-ratio: 1; background: #171a24; transition: background 0.3s; }
.unlock-grid [data-is="first"] { background: #8f8a7f; }
.unlock-grid [data-is="new"] { background: var(--down); }
.unlock-grid [data-is="yours"] { background: var(--gold); box-shadow: 0 0 1.2rem rgb(255 197 61 / 0.7); }
.unlock-share { font-size: 1.15rem; font-weight: 600; }
.unlock-share b { display: block; color: var(--gold); font-family: var(--font-display); font-size: clamp(4.4rem, 2.8rem + 6vw, 9rem); font-weight: 900; font-stretch: 66%; line-height: 0.9; }
.unlock-out { margin-top: 0.4rem; font-size: 1.15rem; }
@media (min-width: 900px) { .unlock-both { grid-template-columns: auto 1fr; align-items: center; } .unlock-grid { width: 48svh; } }

.swap-road { position: relative; display: grid; grid-template-columns: auto 1fr auto; gap: 1rem; align-items: center; padding-block: 2.6rem; font-size: 1.3rem; font-weight: 750; }
.swap-road svg { width: 100%; height: 60px; }
.swap-road i { position: absolute; left: 0; bottom: 1.1rem; width: 1.3rem; height: 1.3rem; border-radius: 50%; background: var(--gold); box-shadow: 0 0 1.6rem rgb(255 197 61 / 0.7); }
.swap-road::after { content: ""; position: absolute; inset: auto 0 1.72rem 1.3rem; border-top: 1px solid rgb(255 255 255 / 0.2); }
.swap-road i { z-index: 1; transition: left 0.9s cubic-bezier(0.5, 0, 0.2, 1); }
.swap[data-on="true"] .swap-road i { left: calc(100% - 1.3rem); }
.swap-road svg { visibility: hidden; }
.swap dl { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.4rem; }
.swap dl > div { min-height: 8.6rem; padding-top: 0.8rem; border-top: 2px solid rgb(255 255 255 / 0.25); transition: border-color 0.5s 0.8s; }
.swap dt { font-weight: 600; }
.swap dd { font-family: var(--font-display); font-size: clamp(1.9rem, 1.4rem + 2.4vw, 3.8rem); font-weight: 900; font-stretch: 66%; line-height: 1; }
.swap[data-on="true"] [data-hot] { border-color: var(--down); }
.swap[data-on="true"] [data-hot] dd { color: var(--down-text); }

.stable svg { display: block; width: 100%; height: clamp(12rem, 34svh, 22rem); border-block: 1px solid rgb(255 255 255 / 0.1); }
.stable .size-top p + p b { color: #f6f1e8; }
.stable[data-slips="true"] .size-top b { color: var(--down-text); }
.stable-says { margin-top: 0.8rem; font-size: 1.25rem; font-weight: 700; }

.drop-lines { display: grid; grid-template-columns: repeat(3, 1fr); height: 24rem; border-top: 2px solid var(--gold); margin-bottom: 1rem; }
.drop-lines > div { position: relative; }
.drop-lines i { position: absolute; left: 0.8rem; top: 0; width: 3px; height: var(--fall); background: linear-gradient(rgb(227 76 102 / 0.2), var(--down)); transform: scaleY(0); transform-origin: 50% 0; transition: transform 1s cubic-bezier(0.5, 0, 0.7, 1); }
.drop-lines p { position: relative; padding-top: 0.6rem; transition: transform 1s cubic-bezier(0.5, 0, 0.7, 1); line-height: 1.25; font-weight: 600; }
.drop-lines b { display: block; font-size: clamp(1.2rem, 1rem + 1vw, 2rem); }
.drop-lines span { color: var(--down-text); transition: opacity 0.4s 0.9s; }
.drop[data-down="true"] i { transform: none; }
.drop[data-down="true"] p { transform: translateY(var(--fall)); }
@media (scripting: enabled) { .drop[data-down="false"] span { opacity: 0; transition: none; } }
@media (scripting: none) { .drop-lines i { transform: none; } .drop-lines p { transform: translateY(var(--fall)); } .unlock-grid [data-is="locked"] { background: var(--down); } }

.reply .shell { padding-block: clamp(4rem, 11svh, 7rem); }
.reply-again { font-family: var(--font-display); font-size: clamp(2.7rem, 1.7rem + 3.8vw, 5.6rem); font-weight: 900; font-stretch: 66%; line-height: 0.9; }
.reply-chat { max-width: 40rem; margin-block: 2rem 1.4rem; }
.reply-typing { color: var(--soft); font-weight: 600; }
.reply-end { color: var(--gold); font-size: 1.4rem; font-weight: 750; outline: 0; }
@media (scripting: enabled) {
  .bubble-you[data-sent="false"] { display: none; }
  .bubble-you[data-sent="true"] { animation: say 0.4s both; }
  .reply[data-over="false"] .reply-typing { visibility: hidden; }
}

.coin-page { margin-top: 1rem; border-top: 1px solid var(--gold); }
.coin-page > div { display: grid; grid-template-columns: 1fr auto; column-gap: 1rem; padding-block: 0.7rem; border-bottom: 1px solid rgb(255 255 255 / 0.14); }
.coin-page dt, .coin-page dt + dd { font-size: 1.2rem; font-weight: 700; }
.coin-page dd + dd { grid-column: 1 / -1; color: var(--soft); }
.coin-page [data-main] dt + dd { color: var(--gold); }
.task-look .coin-page + p { margin-top: 0.6rem; color: var(--soft); }

.cliff-paused { display: grid; place-items: center; padding: 6.5rem 1.25rem 1rem; }
.cliff-paused > div { width: min(100%, 24rem); padding: 1.6rem; border: 1px solid rgb(255 255 255 / 0.22); background: #0b0d14; box-shadow: 0 0 6rem rgb(227 76 102 / 0.22); }
.cliff-paused b { display: block; font-family: var(--font-display); font-size: 4.6rem; font-weight: 900; font-stretch: 66%; line-height: 1; }
.cliff-paused span { display: block; margin-top: 1.2rem; padding: 0.9rem; background: #1b1e29; color: #8d92a3; font-weight: 700; text-align: center; }
.cliff .cliff-paused + .shell { padding-top: 1.5rem; }
@media (min-width: 1024px) { .cliff-paused { position: absolute; z-index: -1; inset: 0 0 0 52%; padding: 2rem; } .cliff .cliff-paused + .shell { padding-block: clamp(4rem, 12svh, 8rem); } .cliff-paused + .shell .cliff-set { max-width: 36rem; } }
`;
export default css;
