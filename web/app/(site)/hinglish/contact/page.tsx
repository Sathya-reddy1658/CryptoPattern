import { ContactView } from "@/components/views/contact";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("hinglish", "contact");

export default function Page() {
  return <ContactView locale="hinglish" />;
}
