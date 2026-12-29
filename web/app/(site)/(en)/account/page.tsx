import { privateMetadata } from "@/lib/seo";
import { AccountView } from "@/components/views/plain";

export const metadata = privateMetadata("en", "account");

export default function Page() {
  return <AccountView locale="en" />;
}
