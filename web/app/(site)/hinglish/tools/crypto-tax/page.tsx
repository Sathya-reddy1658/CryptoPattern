import { TaxView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("crypto-tax", "hinglish");

export default function Page() {
  return <TaxView locale="hinglish" />;
}
