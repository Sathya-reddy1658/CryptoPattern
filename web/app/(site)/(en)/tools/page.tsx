import { ToolsView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("tools", "en");

export default function Page() {
  return <ToolsView locale="en" />;
}
