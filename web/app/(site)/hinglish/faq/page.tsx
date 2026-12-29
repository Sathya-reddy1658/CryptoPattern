import { FaqView } from "@/components/views/pages";
import { docMetadata } from "@/lib/ui/lesson-meta";

export const metadata = docMetadata("hinglish", ["pages"], "faq");

export default function Page() {
  return <FaqView locale="hinglish" />;
}
