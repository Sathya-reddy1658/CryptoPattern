import { shapeSprite } from "@/lib/ui/pattern-space";

/** Flat drawings of all 45 patterns in one file. */
export const GET = () => new Response(shapeSprite(), { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400", "content-security-policy": "default-src 'none'; frame-ancestors 'none'" } });
