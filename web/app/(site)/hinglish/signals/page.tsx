import { SignalsView } from "@/components/views/signals";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("hinglish", "signals");

export default function Page() {
  return <SignalsView locale="hinglish" />;
}
