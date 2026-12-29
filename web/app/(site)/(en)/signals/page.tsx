import { SignalsView } from "@/components/views/signals";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("en", "signals");

export default function Page() {
  return <SignalsView locale="en" />;
}
