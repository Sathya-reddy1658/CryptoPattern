import { packedShapes } from "@/lib/ui/pattern-space";

/** Candles of all 45 patterns for the 3D gallery. */
export const GET = () => Response.json(packedShapes(), { headers: { "cache-control": "public, max-age=86400", "content-security-policy": "default-src 'none'; frame-ancestors 'none'" } });
