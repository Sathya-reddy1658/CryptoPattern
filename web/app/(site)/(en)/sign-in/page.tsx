import { SignInView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("sign-in", "en");

export default function Page() {
  return <SignInView locale="en" />;
}
