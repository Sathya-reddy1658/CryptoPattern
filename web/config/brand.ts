/**
 * The only place the brand name, tagline and handles are chosen.
 * The name is a working name. PLACEHOLDER values must be replaced by the owner.
 */
export const brand = {
  name: "Crypto Pattern",
  tagline: "Crypto signals with the whole trade on show, and a free trading course.",
  taglineHinglish: "Crypto signals jinmein poora trade dikhta hai, aur free trading course.",
  email: "PLACEHOLDER: contact email",
  social: {
    instagram: "PLACEHOLDER: Instagram handle",
    youtube: "PLACEHOLDER: YouTube handle",
  },
};

export const taglineIn = (locale: "en" | "hinglish") => (locale === "en" ? brand.tagline : brand.taglineHinglish);

/** True once the owner has filled a value in. */
export const isSet = (value: string) => !value.startsWith("PLACEHOLDER");
