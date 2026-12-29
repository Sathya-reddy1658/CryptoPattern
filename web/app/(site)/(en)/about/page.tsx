import { WrittenPage } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("en", ["pages"], "about");

export default function Page() {
  return <WrittenPage locale="en" slug="about" />;
}
