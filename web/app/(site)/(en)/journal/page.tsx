import { JournalView } from "@/components/views/journal";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("journal", "en");

export default function Page() {
  return <JournalView locale="en" />;
}
