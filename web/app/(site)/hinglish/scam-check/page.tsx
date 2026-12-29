import { ScamView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("scam-check", "hinglish");

export default function Page() {
  return <ScamView locale="hinglish" />;
}
