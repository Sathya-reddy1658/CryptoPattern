import { GuidesView } from "@/components/views/library";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("en", "guides");

export default function Page() {
  return <GuidesView locale="en" />;
}
