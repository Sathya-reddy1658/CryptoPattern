/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* One order. */
.order-top {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}
.order-top p {
  font-weight: 600;
  line-height: 1.3;
}
.order-top p + p {
  text-align: right;
}
.order-top b {
  display: block;
  font-family: var(--font-display);
  font-size: clamp(3.4rem, 2.2rem + 5vw, 7rem);
  font-weight: 900;
  font-stretch: 66%;
  line-height: 0.88;
}
.order-top p:first-child b {
  color: var(--gold);
  transform-origin: 0 100%;
  animation: jump 0.4s cubic-bezier(0.2, 0.9, 0.25, 1);
}
@keyframes jump {
  from {
    transform: translateY(0.35em);
    opacity: 0.3;
  }
}
.order-book {
  position: relative;
  display: grid;
  grid-template-rows: repeat(4, 1fr);
  height: clamp(16rem, 37svh, 24rem);
  border-block: 1px solid rgb(255 255 255 / 0.16);
  background: linear-gradient(90deg, #07080d, #0b0e16);
}
.order-sale {
  position: absolute;
  right: 0;
  top: 100%;
  padding-top: 0.3rem;
  color: var(--soft);
  font-size: 0.9375rem;
}
.order-line {
  position: absolute;
  inset: 0 58% 0 0;
}
.order-line svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}
.order-line i {
  position: absolute;
  width: 0.9rem;
  height: 0.9rem;
  margin: -0.45rem;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 1.4rem 0.3rem rgb(255 197 61 / 0.55);
}
.order-row {
  display: grid;
  grid-template-columns: 3.4rem 1fr;
  align-items: center;
  gap: 0.6rem;
  margin-left: 43%;
  border-bottom: 1px solid rgb(255 255 255 / 0.05);
}
.order-row b {
  color: var(--soft);
  font-size: 1.1rem;
}
.order-row[data-last="true"] b {
  color: var(--gold);
}
.order-row > span {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 3px;
}
.order-row > span i {
  height: clamp(1.1rem, 3svh, 1.8rem);
  border: 1px solid rgb(255 130 150 / 0.65);
  background: rgb(227 76 102 / 0.24);
  transition:
    background-color 0.2s,
    border-color 0.2s;
}
.order-row > span i[data-taken="true"] {
  border-color: var(--gold);
  background: var(--gold);
}
.order-row small {
  grid-column: 2;
  color: var(--soft);
  font-size: 0.875rem;
}
.order-row:has(small) > span {
  display: none;
}
.order-hand {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.6rem;
  margin-top: 1.4rem;
}
.order-hand b {
  font-size: 1.5rem;
}
.order figcaption {
  display: grid;
  margin-top: 1.2rem;
}
.order figcaption > * {
  grid-area: 1 / 1;
  transition: opacity 0.4s;
}
@media (scripting: enabled) {
  .order[data-done="true"] .order-think,
  .order[data-done="false"] .order-end {
    opacity: 0;
  }
}
@media (scripting: none) {
  .order figcaption > .order-end {
    grid-row: 2;
  }
}
`;
export default css;
