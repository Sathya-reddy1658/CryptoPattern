import { AcademyView } from "@/components/views/academy";
import { hubMetadata } from "@/lib/seo";

export const metadata = hubMetadata("en", "lessons");

export default function Page() {
  return <AcademyView locale="en" />;
}
