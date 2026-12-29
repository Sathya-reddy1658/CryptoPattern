/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
.task-look dl {
  margin-block: 0.9rem 0.7rem;
  border: 1px solid rgb(255 255 255 / 0.18);
  background: #0a0c13;
}
.task-look dl > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.65rem 1rem;
}
.task-look dd {
  font-size: 1.35rem;
  font-weight: 750;
}
.task-look [data-side="last"] {
  border-block: 1px solid rgb(255 255 255 / 0.18);
}
.task-look [data-side="ask"] dd {
  color: var(--down-text);
}
.task-look [data-side="bid"] dd {
  color: var(--up);
}
.task-look b {
  color: var(--gold);
  font-size: 1.25rem;
}
.task-look p span {
  color: var(--soft);
}
`;
export default css;
