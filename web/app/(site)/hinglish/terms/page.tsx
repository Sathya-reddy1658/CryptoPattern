import { sitePageMetadata } from "@/lib/seo";
import { TermsView } from "@/components/views/terms";

export const metadata = sitePageMetadata("hinglish", "terms");

export default function Page() {
  return <TermsView locale="hinglish" />;
}
