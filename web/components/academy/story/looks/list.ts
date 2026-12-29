/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* The list in the dark. */
.list-box {
  position: relative;
  height: min(62svh, 36rem);
  overflow: hidden;
  border-block: 1px solid rgb(255 255 255 / 0.12);
  background: #050609;
  cursor: none;
  touch-action: pan-y;
  user-select: none;
}
.list-box pre {
  position: absolute;
  left: 1rem;
  top: 0.6rem;
  color: #262a36;
  font: 500 0.9375rem / 1.9 ui-monospace, SFMono-Regular, Menlo, monospace;
}
.list-lamp {
  position: absolute;
  left: 0;
  top: 0;
  width: 15rem;
  height: 15rem;
  overflow: hidden;
  border-radius: 50%;
  background: #1a1610;
  transition: opacity 0.6s;
}
.list-lamp::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: radial-gradient(circle, transparent 34%, #050609 70%);
}
.list-lamp pre {
  color: #f0dcae;
}
.list-lamp > div {
  position: absolute;
  inset: 0;
  width: 200vw;
}
.list-row {
  position: absolute;
  padding: 0.5rem 1rem;
  border-block: 1px solid var(--gold);
  background: #14110a;
  color: var(--gold);
  font-size: clamp(1.1rem, 0.95rem + 0.8vw, 1.7rem);
  font-weight: 750;
  white-space: nowrap;
  opacity: 0;
  transform: translate(-50%, -50%) scale(0.92);
  transition:
    opacity 0.35s,
    transform 0.5s cubic-bezier(0.2, 0.9, 0.25, 1);
}
.list[data-found="true"] .list-row {
  opacity: 1;
  transform: translate(-50%, -50%);
}
.list-hand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  max-width: 81.5rem;
  min-height: 3.2rem;
  margin-inline: auto;
  padding-inline: 1.25rem;
  color: var(--gold);
  font-weight: 650;
}
.list[data-found="true"] .list-hand {
  visibility: hidden;
}
.list-truth {
  display: grid;
  gap: 0.6rem 3rem;
  max-width: 81.5rem;
  margin-inline: auto;
  padding-inline: 1.25rem;
}
@media (scripting: enabled) {
  .list[data-found="false"] .list-truth {
    opacity: 0;
  }
  .list-truth {
    transition: opacity 0.6s 0.5s;
  }
}
@media (scripting: none) {
  .list-row {
    opacity: 1;
  }
}
@media (min-width: 1024px) {
  .list-box {
    height: 50svh;
  }
  .list-lamp {
    width: 25rem;
    height: 25rem;
  }
  .list-truth {
    grid-template-columns: 1.1fr 1fr 1fr;
    align-items: start;
  }
}
`;
export default css;
