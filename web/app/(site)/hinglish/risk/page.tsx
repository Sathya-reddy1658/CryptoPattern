import { WrittenPage } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("hinglish", ["pages"], "risk");

export default function Page() {
  return <WrittenPage locale="hinglish" slug="risk" />;
}
