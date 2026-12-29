import { QuizView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("quiz", "hinglish");

export default function Page() {
  return <QuizView locale="hinglish" />;
}
