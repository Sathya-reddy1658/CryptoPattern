import { SimulatorView } from "@/components/views/interactive";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("simulator", "en");

export default function Page() {
  return <SimulatorView locale="en" />;
}
