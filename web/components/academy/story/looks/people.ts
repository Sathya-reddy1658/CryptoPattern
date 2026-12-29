/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* Four people under one chart. */
.people svg {
  display: block;
  width: 100%;
  height: clamp(9rem, 30svh, 17rem);
}
.people ol {
  background: linear-gradient(90deg, transparent 55%, rgb(227 76 102 / 0.17) 55% 73%, transparent 73%);
  border-top: 1px solid rgb(255 255 255 / 0.2);
}
.people li {
  padding-block: 0.9rem 0.8rem;
  border-bottom: 1px solid rgb(255 255 255 / 0.12);
  line-height: 1.35;
}
.people li b {
  font-size: 1.15rem;
  font-weight: 750;
}
.people li p + i + p {
  color: var(--soft);
}
.people li i {
  position: relative;
  display: block;
  width: max(var(--long), 0.6rem);
  height: 0.5rem;
  margin-block: 0.75rem 0.5rem;
  margin-left: var(--from);
  background: #ece7dc;
}
.people li[data-gone="true"] i {
  background: linear-gradient(90deg, #ece7dc 40%, var(--down));
}
.people li[data-gone="true"] i::after {
  content: "×";
  position: absolute;
  left: 100%;
  top: 50%;
  padding-left: 0.3rem;
  color: var(--down-text);
  font-size: 1.8rem;
  font-weight: 800;
  line-height: 0;
}
.people li[data-gone="true"] p + i + p {
  color: var(--down-text);
}
.people figcaption {
  margin-top: 1.4rem;
  font-weight: 750;
}
`;
export default css;
