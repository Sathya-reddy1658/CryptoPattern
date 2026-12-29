import { HowToView } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("en", ["pages"], "how-to-use");

export default function Page() {
  return <HowToView locale="en" />;
}
