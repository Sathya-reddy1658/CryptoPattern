import { PatternsView } from "@/components/views/patterns";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("en", "patterns");

export default function Page() {
  return <PatternsView locale="en" />;
}
