import { WrittenPage } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("en", ["pages"], "privacy");

export default function Page() {
  return <WrittenPage locale="en" slug="privacy" />;
}
