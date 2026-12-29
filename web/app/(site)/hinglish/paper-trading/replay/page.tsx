import { privateMetadata } from "@/lib/seo";
import { ReplayView } from "@/components/views/paper-replay";

export const metadata = privateMetadata("hinglish", "paper-trading/replay");

export default function Page() {
  return <ReplayView locale="hinglish" />;
}
