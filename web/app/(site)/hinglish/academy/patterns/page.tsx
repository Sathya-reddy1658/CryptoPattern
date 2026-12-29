import { PatternsView } from "@/components/views/patterns";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("hinglish", "patterns");

export default function Page() {
  return <PatternsView locale="hinglish" />;
}
