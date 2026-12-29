import { patternPicture, pictureName } from "@/lib/ui/pattern-picture";
import { patternStars } from "@/lib/ui/pattern-space";

const byFile = () => new Map((["en", "hinglish"] as const).flatMap((locale) => patternStars(locale).map((p) => [pictureName(p.slug, locale), { slug: p.slug, name: p.name, locale }] as const)));

/** Made once, while the site is built. */
export const generateStaticParams = () => [...byFile().keys()].map((file) => ({ file }));

export async function GET(_: Request, { params }: RouteContext<"/pictures/patterns/[file]">) {
  const found = byFile().get((await params).file);
  if (!found) return new Response("Not found", { status: 404 });
  return new Response(patternPicture(found.slug, found.name, found.locale), { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400", "content-security-policy": "default-src 'none'; frame-ancestors 'none'" } });
}
