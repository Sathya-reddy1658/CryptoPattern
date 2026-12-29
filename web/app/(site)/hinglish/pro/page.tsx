import { ProView } from "@/components/views/pro";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("hinglish", "pro");

export default function Page() {
  return <ProView locale="hinglish" />;
}
