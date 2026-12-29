import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["terms"].title.en,
  description: trustPages["terms"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="terms" />;
}
