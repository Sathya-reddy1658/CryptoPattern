import { SoonView } from "@/components/views/plain";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("academy", "en");

export default function Page() {
  return <SoonView locale="en" page="academy" />;
}
