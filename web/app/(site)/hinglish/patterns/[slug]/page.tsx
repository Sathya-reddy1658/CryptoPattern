import { contentRoute } from "@/lib/ui/content-route";

const route = contentRoute("patterns", "hinglish");

export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.Page;
