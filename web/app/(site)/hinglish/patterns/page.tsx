import { PatternsView } from "@/components/views/academy";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("patterns", "hinglish");

export default function Page() {
  return <PatternsView locale="hinglish" />;
}
