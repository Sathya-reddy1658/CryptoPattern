import { ResultsView } from "@/components/views/signals";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("hinglish", "results");

export default function Page() {
  return <ResultsView locale="hinglish" />;
}
