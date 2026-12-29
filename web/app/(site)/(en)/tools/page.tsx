import { ToolsView } from "@/components/views/tools";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("en", "tools");

export default function Page() {
  return <ToolsView locale="en" />;
}
