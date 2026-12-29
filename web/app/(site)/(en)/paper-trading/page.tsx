import { sitePageMetadata } from "@/lib/seo";
import { PaperTradingView } from "@/components/views/paper-trading";

export const metadata = sitePageMetadata("en", "paper-trading");

export default function Page() {
  return <PaperTradingView locale="en" />;
}
