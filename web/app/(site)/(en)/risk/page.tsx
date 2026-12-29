import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["risk"].title.en,
  description: trustPages["risk"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="risk" />;
}
