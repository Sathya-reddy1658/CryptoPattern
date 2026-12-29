import { readFileSync } from "node:fs";

/** What the check expects of the site. Change these lists when the site changes on purpose. */
export const SITE = "https://seo-check.invalid";
export const HTML_LANG = { en: "en-IN", hinglish: "hi-Latn" };
/** hreflang codes, as in lib/seo/site.ts */
export const HREFLANG = { en: "en", hinglish: "hi-Latn" };

export const languageOf = (path) => (path === "/hinglish" || path.startsWith("/hinglish/") ? "hinglish" : "en");
export const inLanguage = (path, language) => {
  const plain = path === "/hinglish" ? "/" : path.replace(/^\/hinglish(?=\/)/, "");
  return language === "en" ? plain : plain === "/" ? "/hinglish" : `/hinglish${plain}`;
};
const plain = (path) => inLanguage(path, "en");

/** Personal pages and single signals: never in a search result, but open to crawlers, so that they can read the noindex. */
export const isPrivate = (path) => /^\/(account|journal|sign-in|paper-trading\/replay)(\/|$)|^\/signals\/./.test(plain(path));
export const LIST_PAGES = ["/academy", "/academy/patterns", "/academy/guides", "/academy/glossary"];
/** Built from content/: these carry Article data and a "Checked on" date. */
export const isContentPage = (path) => /^\/academy\/./.test(plain(path)) && !LIST_PAGES.includes(plain(path));
export const isListPage = (path) => LIST_PAGES.includes(plain(path));
export const isHome = (path) => plain(path) === "/";

/** One address of each kind that is made on demand, so the build does not list it. */
export const EXTRA_PATHS = ["/signals/seo-check", "/hinglish/signals/seo-check"];

/** May answer 404: hidden until the owner's details are in config/owner.ts. A link to a hidden page is still a broken link. */
export const MAY_BE_HIDDEN = new Set(["/contact", "/hinglish/contact"]);

/** Nothing is here, so each must answer 404. A 200 is a "soft 404", which search engines count against a site. */
export const MADE_UP_PATHS = ["", "/academy", "/academy/patterns", "/academy/guides", "/academy/glossary"].flatMap((p) => [`${p}/seo-check-nothing-here`, `/hinglish${p}/seo-check-nothing-here`]);

export const ALLOWED_TYPES = new Set(["Organization", "WebSite", "WebPage", "Article", "BreadcrumbList", "ListItem", "ProfilePage", "Person", "VideoObject", "Dataset", "DataDownload", "ImageObject", "ContactPoint"]);
export const REQUIRED_FIELDS = {
  Organization: ["name", "url"],
  WebSite: ["name", "url"],
  Article: ["headline", "dateModified", "image"],
  BreadcrumbList: ["itemListElement"],
  ProfilePage: ["mainEntity"],
  VideoObject: ["name", "thumbnailUrl", "uploadDate"],
  Dataset: ["name", "description"],
  Person: ["name"],
};

export const SHARE_TAGS = ["og:title", "og:description", "og:url", "og:site_name", "og:locale", "og:type", "og:image", "og:image:alt", "twitter:card", "twitter:title", "twitter:description", "twitter:image"];
export const IMAGE = { width: 1200, height: 630, maxBytes: 300 * 1024, address: /^\/og\/|opengraph-image|twitter-image/ };
export const WARN = { title: [15, 65], description: [70, 165], htmlBytes: 200 * 1024, timesTypical: 1.5 };
// Page weight: a page is named when it is over htmlBytes and also 1.5 times the typical page. The stylesheet is inside every
// page (inlineCss, measured faster on slow phones), so a fixed limit would name all of them or none.

export const { searchBots: SEARCH_BOTS, trainingBots: TRAINING_BOTS, closed: CLOSED } = JSON.parse(readFileSync(new URL("../../lib/seo/crawlers.json", import.meta.url), "utf8"));
