import { ProgressView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("progress", "en");

export default function Page() {
  return <ProgressView locale="en" />;
}
