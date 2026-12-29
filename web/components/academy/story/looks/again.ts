/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* The same moment again. */
.again {
  min-height: max(calc(100svh - 7.4rem), 52rem, 29vw);
  border-top: 1px solid rgb(255 255 255 / 0.09);
}
.again .open-now {
  max-width: 21rem;
}
.again .tape {
  top: 11rem;
  bottom: 27rem;
  border: 0;
  background: none;
}
@media (min-width: 900px) {
  .again {
    min-height: max(calc(100svh - 7.4rem), 44rem, 29vw);
  }
  .again .open-now {
    max-width: none;
  }
  .again .tape {
    top: 0;
    bottom: 38%;
    background: radial-gradient(46rem 30rem at 92% 36%, rgb(43 212 140 / 0.16), transparent 70%);
  }
}
.again-marks {
  display: grid;
  gap: 0.4rem 1.5rem;
  margin-bottom: 1.6rem;
}
.again-marks li {
  padding-left: 0.8rem;
  border-left: 2px solid var(--gold);
  font-size: 1.1rem;
  font-weight: 650;
  line-height: 1.35;
}
@media (min-width: 900px) {
  .again-marks {
    grid-template-columns: repeat(3, 1fr);
    margin-bottom: 2.4rem;
  }
}
@media (scripting: enabled) {
  .again[data-seen="false"] .again-marks li {
    opacity: 0;
  }
  .again[data-seen="true"] .again-marks li {
    animation: say 0.6s both;
  }
  .again-marks li:nth-child(1) {
    animation-delay: 0.4s;
  }
  .again-marks li:nth-child(2) {
    animation-delay: 1.5s;
  }
  .again-marks li:nth-child(3) {
    animation-delay: 2.6s;
  }
}
.again-hand {
  position: relative;
  z-index: 2;
  width: 100%;
  padding-bottom: 2.4rem;
}
.again-ask {
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 1.5rem + 2.7vw, 4.2rem);
  font-weight: 900;
  font-stretch: 66%;
  line-height: 0.95;
}
.again-hand label {
  display: block;
  margin-top: 0.8rem;
}
.again-hand label > span {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-weight: 600;
}
.again-hand label b {
  font-size: 1.4rem;
}
.again-left {
  font-size: clamp(1.15rem, 1.05rem + 0.5vw, 1.45rem);
  font-weight: 650;
  line-height: 1.35;
}
.again-left b {
  color: var(--gold);
  font-size: 1.35em;
}
.again-left span {
  color: var(--soft);
}
`;
export default css;
