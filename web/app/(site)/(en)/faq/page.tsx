import { FaqView } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("en", ["pages"], "faq");

export default function Page() {
  return <FaqView locale="en" />;
}
