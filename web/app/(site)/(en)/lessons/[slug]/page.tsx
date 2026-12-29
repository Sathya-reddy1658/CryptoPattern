import { contentRoute } from "@/lib/ui/content-route";

const route = contentRoute("lessons", "en");

export const generateStaticParams = route.params;
export const generateMetadata = route.metadata;
export default route.Page;
