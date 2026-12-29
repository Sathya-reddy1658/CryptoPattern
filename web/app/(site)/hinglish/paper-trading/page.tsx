import { sitePageMetadata } from "@/lib/seo";
import { PaperTradingView } from "@/components/views/paper-trading";

export const metadata = sitePageMetadata("hinglish", "paper-trading");

export default function Page() {
  return <PaperTradingView locale="hinglish" />;
}
