/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* One trade, both ways. */
.both {
  display: grid;
  gap: 1.2rem 4rem;
}
.both-sum > p {
  font-size: 1.15rem;
  font-weight: 650;
}
.both-sum > b {
  display: block;
  font-family: var(--font-display);
  font-size: clamp(5rem, 3rem + 8vw, 10.5rem);
  font-weight: 900;
  font-stretch: 66%;
  line-height: 0.84;
}
.both-sum ol {
  margin-top: 1rem;
  border-top: 1px solid rgb(255 255 255 / 0.2);
}
.both-sum li {
  gap: 1rem;
  display: flex;
  justify-content: space-between;
  padding-block: 0.4rem;
  border-bottom: 1px solid rgb(255 255 255 / 0.1);
  font-weight: 600;
}
.both-chart {
  position: relative;
}
.both-chart svg {
  display: block;
  width: 100%;
  overflow: visible;
}
.both-knob {
  position: absolute;
  left: 75%;
  display: grid;
  width: 3.4rem;
  height: 3.4rem;
  place-items: center;
  margin: -1.7rem;
  border: 2px solid var(--gold);
  border-radius: 50%;
  background: #0a0b10;
  color: var(--gold);
  font-size: 1.4rem;
  font-weight: 700;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.both-hand span {
  color: var(--gold);
  font-weight: 650;
}
.both-hand b {
  margin-left: 0.4rem;
  font-size: 1.3rem;
}
@media (min-width: 1024px) {
  .both {
    grid-template-columns: 5fr 7fr;
    align-items: center;
  }
  .both-hand {
    grid-column: 2;
  }
  .both figcaption {
    grid-column: 1 / -1;
  }
}

.both-sum li > :last-child {
  white-space: nowrap;
}
`;
export default css;
