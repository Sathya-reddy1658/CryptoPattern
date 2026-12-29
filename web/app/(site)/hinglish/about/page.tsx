import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["about"].title.hinglish,
  description: trustPages["about"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="about" />;
}
