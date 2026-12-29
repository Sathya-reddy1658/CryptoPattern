import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["corrections"].title.en,
  description: trustPages["corrections"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="corrections" />;
}
