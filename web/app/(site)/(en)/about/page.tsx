import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["about"].title.en,
  description: trustPages["about"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="about" />;
}
