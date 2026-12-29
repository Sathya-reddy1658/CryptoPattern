import { ReplayView, replayMeta } from "@/components/views/paper-replay";

export const metadata = replayMeta("hinglish");

export default function Page() {
  return <ReplayView locale="hinglish" />;
}
