import { ToolsView } from "@/components/views/tools";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("hinglish", "tools");

export default function Page() {
  return <ToolsView locale="hinglish" />;
}
