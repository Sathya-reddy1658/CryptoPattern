import { ReplayView, replayMeta } from "@/components/views/paper-replay";

export const metadata = replayMeta("en");

export default function Page() {
  return <ReplayView locale="en" />;
}
