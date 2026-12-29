import { SignalView } from "@/components/views/signals";
import { privateMetadata } from "@/lib/seo";

export const metadata = privateMetadata("hinglish", "signal");
/** The server waits for the signal, so its public part is in the page without JavaScript. */
export const instant = false;

/** Holds only what a guest may see. The browser asks again for what this person may see. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <SignalView locale="hinglish" id={(await params).id} />;
}
