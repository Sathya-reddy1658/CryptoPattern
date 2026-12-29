import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["privacy"].title.hinglish,
  description: trustPages["privacy"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="privacy" />;
}
