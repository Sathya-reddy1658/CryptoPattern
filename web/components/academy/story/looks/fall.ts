/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* The fall: the page itself is the ruler. */
.fall {
  position: relative;
  background: linear-gradient(#07080d, #12060b);
}
.fall-pin {
  position: relative;
  height: 40rem;
  overflow: hidden;
}
.fall-shaft {
  position: absolute;
  inset: 3rem 0 auto;
  height: 34rem;
}
.fall-shaft > i {
  position: absolute;
  left: 58%;
  top: 0;
  width: clamp(6rem, 26vw, 22rem);
  height: 84.06%;
  /* One fine line for every ₹100, so the speed of the fall can be seen. */
  background: linear-gradient(rgb(7 8 13 / 0.5) 1px, transparent 1px) 0 0 / 100% calc(100% / 84.06), linear-gradient(90deg, #a92f48, #e34c66 45%, #8d2239);
  box-shadow: 0 0 5rem rgb(227 76 102 / 0.35);
}
.fall-shaft :is(b, span) {
  position: absolute;
  right: 0;
  left: 0;
  padding: 0.3rem 0.8rem;
  text-align: right;
  border-top: 1px solid rgb(255 255 255 / 0.18);
  color: var(--soft);
  font-weight: 600;
}
.fall-shaft .fall-top {
  top: 0;
  border-color: var(--gold);
  color: var(--gold);
  font-size: 1.2rem;
}
.fall-sum {
  position: absolute;
  inset: auto 0 6.4rem;
  font-size: 1.4rem;
  font-weight: 650;
}
.fall-sum b {
  display: block;
  font-family: var(--font-display);
  font-size: clamp(4.6rem, 2.6rem + 9vw, 11rem);
  font-weight: 900;
  font-stretch: 66%;
  line-height: 0.85;
  text-shadow: 0 0 2rem #07080d;
}
.fall-end {
  position: absolute;
  inset: auto 0 1rem;
  font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem);
  font-weight: 650;
  line-height: 1.35;
}
.fall-go {
  display: none;
}
.fall[data-live="true"] {
  height: 420svh;
}
.fall[data-live="true"] .fall-pin {
  position: sticky;
  top: 0;
  height: 100svh;
}
.fall[data-live="true"] .fall-shaft {
  inset: 46svh 0 auto;
  height: 500svh;
  will-change: transform;
}
.fall[data-live="true"] .fall-sum {
  inset: calc(46svh - 0.4rem) 0 auto;
  transform: translateY(-100%);
}
.fall[data-live="true"] .fall-go {
  position: absolute;
  inset: auto 0 6rem;
  display: block;
  color: var(--gold);
  font-weight: 650;
  text-align: center;
  transition: opacity 0.3s;
}
.fall[data-live="true"][data-on="true"] .fall-go {
  opacity: 0;
}
.fall[data-live="true"] .fall-end {
  inset: calc(46svh + 1.4rem) 0 auto;
  opacity: 0;
  transition: opacity 0.5s;
}
.fall[data-live="true"][data-end="true"] .fall-end {
  opacity: 1;
}
.scene-fall .part-words {
  margin-top: 0;
}
`;
export default css;
