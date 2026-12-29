import { PlayView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("play", "hinglish");

export default function Page() {
  return <PlayView locale="hinglish" />;
}
