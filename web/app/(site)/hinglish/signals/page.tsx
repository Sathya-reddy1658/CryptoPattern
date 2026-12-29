import { notFound } from "next/navigation";
import { SignalsView } from "@/components/views/interactive";
import { signalsArePublic } from "@/lib/ui/flags";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = { ...metaFor("signals", "hinglish"), robots: { index: false } };

export default function Page() {
  if (!signalsArePublic()) notFound();
  return <SignalsView locale="hinglish" />;
}
