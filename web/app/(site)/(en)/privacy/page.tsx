import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["privacy"].title.en,
  description: trustPages["privacy"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="privacy" />;
}
