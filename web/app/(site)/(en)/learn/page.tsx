import { LearnView } from "@/components/views/academy";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("learn", "en");

export default function Page() {
  return <LearnView locale="en" />;
}
