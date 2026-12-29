import { PositionSizeView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("position-size", "hinglish");

export default function Page() {
  return <PositionSizeView locale="hinglish" />;
}
