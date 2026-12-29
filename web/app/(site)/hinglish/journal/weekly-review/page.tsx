import { WeeklyView } from "@/components/views/weekly";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("weekly-review", "hinglish");

export default function Page() {
  return <WeeklyView locale="hinglish" />;
}
