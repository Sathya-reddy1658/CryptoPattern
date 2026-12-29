import { HomeView } from "@/components/views/home";
import { metaFor } from "@/lib/ui/page-meta";

export const metadata = metaFor("home", "en");

export default function Page() {
  return <HomeView locale="en" />;
}
