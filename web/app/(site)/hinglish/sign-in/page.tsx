import { SignInView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("sign-in", "hinglish");

export default function Page() {
  return <SignInView locale="hinglish" />;
}
