import { privateMetadata } from "@/lib/seo";
import { WeeklyView } from "@/components/views/weekly";

export const metadata = privateMetadata("hinglish", "journal/weekly-review");

export default function Page() {
  return <WeeklyView locale="hinglish" />;
}
