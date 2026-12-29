import { privateMetadata } from "@/lib/seo";
import { SignInView } from "@/components/views/plain";

export const metadata = privateMetadata("hinglish", "sign-in");

export default function Page() {
  return <SignInView locale="hinglish" />;
}
