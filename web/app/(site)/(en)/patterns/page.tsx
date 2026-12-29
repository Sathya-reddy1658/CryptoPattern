import { PatternsView } from "@/components/views/academy";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("patterns", "en");

export default function Page() {
  return <PatternsView locale="en" />;
}
