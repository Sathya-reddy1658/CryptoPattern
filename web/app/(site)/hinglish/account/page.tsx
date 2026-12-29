import { AccountView } from "@/components/views/plain";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = { ...metaFor("account", "hinglish"), robots: { index: false } };

export default function Page() {
  return <AccountView locale="hinglish" />;
}
