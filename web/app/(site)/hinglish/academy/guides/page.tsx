import { GuidesView } from "@/components/views/library";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("hinglish", "guides");

export default function Page() {
  return <GuidesView locale="hinglish" />;
}
