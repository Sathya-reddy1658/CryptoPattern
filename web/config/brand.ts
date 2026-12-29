/**
 * The only place the brand name, tagline and handles are chosen.
 * The name is a working name. PLACEHOLDER values must be replaced by the owner.
 */
/** PRO in rupees. Confirmed by the owner on 29 December 2026. Change it here and nowhere else. */
export const proPrice = { monthly: 499, yearly: 3999 };

export const brand = {
  name: "Crypto Pattern",
  tagline: {
    en: "Crypto signals with the whole trade on show, and a free trading course.",
    hinglish: "Crypto signals jinmein poora trade dikhta hai, aur free trading course.",
  },
  email: "PLACEHOLDER: contact email",
  social: {
    instagram: "PLACEHOLDER: Instagram handle",
    youtube: "PLACEHOLDER: YouTube handle",
  },
};

/** True once the owner has filled a value in. */
export const isSet = (value: string) => !value.startsWith("PLACEHOLDER");
