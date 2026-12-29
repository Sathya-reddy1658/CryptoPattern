import { ProView } from "@/components/views/pro";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("en", "pro");

export default function Page() {
  return <ProView locale="en" />;
}
