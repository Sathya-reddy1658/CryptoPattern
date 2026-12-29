import { SoonView } from "@/components/views/plain";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("pro", "hinglish");

export default function Page() {
  return <SoonView locale="hinglish" page="pro" />;
}
