import { homeMetadata } from "@/lib/seo";
import { HomeView } from "@/components/views/home";

export const metadata = homeMetadata("hinglish");

export default function Page() {
  return <HomeView locale="hinglish" />;
}
