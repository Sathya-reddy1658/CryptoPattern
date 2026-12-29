import { ContactView } from "@/components/views/contact";
import { sitePageMetadata } from "@/lib/seo";

export const metadata = sitePageMetadata("en", "contact");

export default function Page() {
  return <ContactView locale="en" />;
}
