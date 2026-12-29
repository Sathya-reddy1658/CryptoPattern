/** Old addresses to new ones, permanent. Use in next.config.ts: `redirects: async () => redirects`. */
const MAP: [from: string, to: string][] = [
  ["/learn", "/academy"],
  ["/lessons", "/academy"],
  ["/lessons/:slug", "/academy/:slug"],
  ["/patterns", "/academy/patterns"],
  ["/patterns/:slug", "/academy/patterns/:slug"],
  ["/glossary", "/academy/glossary"],
  ["/glossary/a-z", "/academy/glossary"],
  ["/glossary/:slug", "/academy/glossary/:slug"],
  ["/guides", "/academy/guides"],
  ["/guides/we-tested-15-patterns", "/academy/guides/we-tested-45-patterns"],
  ["/guides/:slug", "/academy/guides/:slug"],
  ["/safety", "/academy/guides"],
  ["/safety/:slug", "/academy/guides/:slug"],
  ["/scam-check", "/academy/guides/fake-signal-groups"],
  ["/method", "/academy/guides/how-we-test-patterns"],
  ["/corrections", "/about"],
  ["/official-handles", "/about"],
  ["/quiz", "/academy"],
  ["/play", "/academy"],
  ["/progress", "/account"],
  ["/simulator", "/tools"],
  ["/tools/:tool", "/tools"],
];

/** Order matters: the first match wins, so exact addresses come before `:slug`. */
export const redirects = ["", "/hinglish"].flatMap((prefix) =>
  MAP.map(([from, to]) => ({ source: prefix + from, destination: prefix + to, permanent: true })));
