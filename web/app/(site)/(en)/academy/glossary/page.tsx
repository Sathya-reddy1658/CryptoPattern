import { GlossaryView } from "@/components/views/glossary";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("en", "glossary");

export default function Page() {
  return <GlossaryView locale="en" />;
}
