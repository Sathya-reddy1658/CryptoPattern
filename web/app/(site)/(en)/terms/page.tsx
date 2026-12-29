import { sitePageMetadata } from "@/lib/seo";
import { TermsView } from "@/components/views/terms";

export const metadata = sitePageMetadata("en", "terms");

export default function Page() {
  return <TermsView locale="en" />;
}
