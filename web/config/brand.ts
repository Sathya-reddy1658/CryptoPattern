/**
 * The only place the brand name, tagline, handles and look are chosen.
 * The name is a working name. PLACEHOLDER values must be replaced by the owner.
 */
export type ThemeName = "laal-farsh" | "holi-subah" | "kadapa-raat";

export const brand: {
  name: string;
  tagline: { en: string; hinglish: string };
  theme: ThemeName;
  email: string;
  social: { instagram: string; youtube: string };
} = {
  name: "Crypto Pattern",
  tagline: {
    en: "Practise on real past charts. See honest results.",
    hinglish: "Asli purane charts par practice. Sach ke saath.",
  },
  /** Visual direction. See docs/design-directions/. */
  theme: "laal-farsh",
  email: "PLACEHOLDER: contact email",
  social: {
    instagram: "PLACEHOLDER: Instagram handle",
    youtube: "PLACEHOLDER: YouTube handle",
  },
};

/** True once the owner has filled a value in. */
export const isSet = (value: string) => !value.startsWith("PLACEHOLDER");
