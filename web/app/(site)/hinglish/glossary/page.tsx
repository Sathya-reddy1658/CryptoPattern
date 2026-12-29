import { GlossaryView } from "@/components/views/academy";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("glossary", "hinglish");

export default function Page() {
  return <GlossaryView locale="hinglish" />;
}
