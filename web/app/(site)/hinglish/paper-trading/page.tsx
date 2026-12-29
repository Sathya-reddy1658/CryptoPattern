import { PaperTradingView } from "@/components/views/paper-trading";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("paper-trading", "hinglish");

export default function Page() {
  return <PaperTradingView locale="hinglish" />;
}
