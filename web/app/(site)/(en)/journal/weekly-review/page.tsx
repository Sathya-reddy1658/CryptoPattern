import { WeeklyView } from "@/components/views/weekly";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("weekly-review", "en");

export default function Page() {
  return <WeeklyView locale="en" />;
}
