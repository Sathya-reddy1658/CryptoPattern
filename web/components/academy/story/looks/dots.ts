/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
.cliff-dots {
  aspect-ratio: 100 / 160;
  width: 100%;
  background: radial-gradient(circle, var(--gold) 34%, transparent 40%) 0 0 / calc(100% / 100) calc(100% / 160);
  mask-image: linear-gradient(#000 70%, rgb(0 0 0 / 0.15));
}
@media (min-width: 900px) {
  .cliff-dots {
    position: absolute;
    z-index: -1;
    right: 0;
    top: 0;
    aspect-ratio: 160 / 100;
    width: 62%;
    background-size: calc(100% / 160) calc(100% / 100);
    mask-image: linear-gradient(90deg, rgb(0 0 0 / 0.08), #000 60%);
  }
}
@media (min-width: 900px) {
  .cliff .shell {
    min-height: 40vw;
  }
}
@media (max-width: 899px) {
  .cliff .shell {
    margin-top: -52%;
    padding-top: 0;
    background: linear-gradient(transparent, #06070b 16%);
  }
  .cliff .cliff-set {
    padding-top: 5rem;
  }
}
`;
export default css;
