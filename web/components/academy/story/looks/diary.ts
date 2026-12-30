/** Styles of lesson 30. */
const css = `
.tenbars { display: block; width: 100%; max-height: 30svh; }
.felt { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.3rem; max-width: 46rem; margin: 0.5rem auto 0; font-size: 0.85rem; list-style: none; padding: 0; transition: opacity 0.3s; }
.felt[data-on="false"] { opacity: 0; }
.felt[data-on="true"] [data-hot="true"] { color: var(--down-text); font-weight: 800; }
.page { max-width: 60rem; margin-block: 0.4rem 1.2rem; }
.page h3 { margin-top: 0.9rem; color: var(--gold); font-size: 0.95rem; font-weight: 700; }
.page p { display: flex; justify-content: space-between; gap: 1rem; min-height: 2.9rem; align-items: end; padding-bottom: 0.4rem; border-bottom: 1px solid #3a4056; }
.page span { color: var(--soft); }
.page b { text-align: right; }
.whatisr svg, .otherluck svg, .threelies svg { display: block; width: 100%; max-height: 32svh; margin-block: 0.4rem 0.8rem; }
.wholepage table { width: 100%; margin-block: 0.8rem; border-collapse: collapse; font-size: 0.98rem; }
.wholepage th { color: var(--soft); font-weight: 600; text-align: left; }
.wholepage :is(td, th) { padding: 0.42rem 0.3rem; border-bottom: 1px solid #2c3145; }
.wholepage tr[data-hot="true"] { color: var(--down-text); font-weight: 750; }
.wholepage tr { transition: opacity 0.3s; }
.wholepage tr[data-gone="true"] { opacity: 0.3; text-decoration: line-through; }
.otherluck .sums b { white-space: nowrap; }
.onefix .verdict { min-height: 6.5rem; }
`;
export default css;
