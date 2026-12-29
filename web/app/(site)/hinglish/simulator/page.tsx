import { SimulatorView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("simulator", "hinglish");

export default function Page() {
  return <SimulatorView locale="hinglish" />;
}
