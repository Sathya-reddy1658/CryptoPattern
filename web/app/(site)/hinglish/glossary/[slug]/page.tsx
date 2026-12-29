import { contentRoute } from "@/lib/ui/content-route";

const route = contentRoute("glossary", "hinglish");

export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.Page;
