import { LearnView } from "@/components/views/academy";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("learn", "hinglish");

export default function Page() {
  return <LearnView locale="hinglish" />;
}
