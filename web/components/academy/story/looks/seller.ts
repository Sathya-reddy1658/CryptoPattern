/** Styles of one kind of scene. Only the lessons that use it send them. */
const css = `
/* The other side. */
.seller-both {
  position: relative;
  display: grid;
}
.seller-side {
  position: relative;
  display: grid;
  gap: 0.4rem;
  padding: 1.6rem 1.25rem;
  background: radial-gradient(80% 90% at 100% 50%, rgb(255 197 61 / 0.07), transparent 70%), #090b11;
}
.seller-side[data-side="sell"] {
  padding-top: 5.4rem;
  background: radial-gradient(80% 90% at 100% 20%, rgb(90 116 255 / 0.17), transparent 70%), #0c0f1a;
}
.seller-side[data-side="buy"] {
  padding-bottom: 5.4rem;
}
.seller-side p span {
  color: var(--soft);
  font-weight: 650;
}
.seller-side p b {
  display: block;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 1.5rem + 2.7vw, 4rem);
  font-weight: 900;
  font-stretch: 68%;
  line-height: 0.95;
}
.seller-side svg {
  width: 100%;
  height: clamp(7rem, 17svh, 12rem);
}
.seller-side em {
  justify-self: end;
  padding: 0.4rem 1.2rem;
  border: 1.5px solid var(--gold);
  font-size: 1.15rem;
  font-style: normal;
  font-weight: 750;
}
.seller-deal {
  position: absolute;
  left: 50%;
  top: 50%;
  display: grid;
  width: max-content;
  max-width: 92%;
  padding: 0.8rem 1.4rem;
  background: #f6f1e8;
  color: #0a0b10;
  font-weight: 650;
  line-height: 1.25;
  text-align: center;
  transform: translate(-50%, -50%);
}
.seller-deal b {
  font-family: var(--font-display);
  font-size: clamp(2.4rem, 1.7rem + 2.6vw, 4rem);
  font-weight: 900;
  font-stretch: 66%;
  line-height: 0.95;
}
.seller figcaption {
  padding-top: 1.6rem;
}
@media (min-width: 900px) {
  .seller-both {
    grid-template-columns: 1fr 1fr;
  }
  .seller-side {
    padding: 2.6rem 2.6rem 3rem !important;
  }
  .seller-side svg {
    height: 34svh;
  }
}
`;
export default css;
