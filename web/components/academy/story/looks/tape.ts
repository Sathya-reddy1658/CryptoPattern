/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* The chart of the story. */
.tape {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-top: 4rem solid transparent;
  background: radial-gradient(46rem 30rem at 92% 36%, rgb(43 212 140 / 0.16), transparent 70%), linear-gradient(#07080d, #0a0d17);
}
.tape-move,
.tape-move svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.tape-glow {
  opacity: 0.7;
  filter: blur(16px);
}
:is(.tape-line, .tape-paid) {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.tape-line::before,
.tape-paid::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 1px;
  background: linear-gradient(90deg, transparent 20%, rgb(255 255 255 / 0.5));
}
.tape-line p {
  position: absolute;
  right: 0.6rem;
  top: 0;
  padding: 0.3rem 0.6rem 0.35rem;
  background: #f6f1e8;
  color: #0a0b10;
  line-height: 1.15;
  transform: translateY(-50%);
}
.tape-line small {
  display: block;
  font-size: 0.875rem;
  font-weight: 600;
}
.tape-line b {
  font-size: clamp(1.15rem, 1rem + 0.6vw, 1.6rem);
  font-weight: 800;
}
.tape-paid {
  opacity: 0;
  transition: opacity 0.4s 1s;
}
.tape-paid::before {
  background: linear-gradient(90deg, transparent 10%, var(--gold));
}
.tape-paid span {
  position: absolute;
  right: 0.7rem;
  bottom: 100%;
  padding-bottom: 0.3rem;
  color: var(--gold);
  font-weight: 700;
}

@media (min-width: 1024px) {
  .tape-line p,
  .tape-paid span {
    right: 2rem;
  }
}
.open:is([data-stage="bought"], [data-stage="asked"]) .tape-paid {
  opacity: 1;
}
`;
export default css;
