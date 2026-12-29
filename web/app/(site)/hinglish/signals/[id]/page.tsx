import { privateMetadata } from "@/lib/seo";
import { SignalView } from "@/components/views/signals";

export const metadata = privateMetadata("hinglish", "signal");

/** The signal is read in the browser, because what it shows depends on who is looking. */
export default function Page() {
  return <SignalView locale="hinglish" />;
}
