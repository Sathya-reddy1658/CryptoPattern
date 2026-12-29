import { privateMetadata } from "@/lib/seo";
import { JournalView } from "@/components/views/journal";

export const metadata = privateMetadata("hinglish", "journal");

export default function Page() {
  return <JournalView locale="hinglish" />;
}
