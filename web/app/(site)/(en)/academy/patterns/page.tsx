import { PatternsView } from "@/components/views/library";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("en", "patterns");

export default function Page() {
  return <PatternsView locale="en" />;
}
