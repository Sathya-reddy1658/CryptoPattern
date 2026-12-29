import { contentRoute } from "@/lib/ui/content-route";

const route = contentRoute("patterns", "hinglish");

// Known pages are prerendered. Unknown addresses wait for the lookup, so they get a real 404 status.
export const ensureStatic = "navigation";
export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.Page;
