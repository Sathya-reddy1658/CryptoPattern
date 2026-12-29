import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["method"].title.en,
  description: trustPages["method"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="method" />;
}
