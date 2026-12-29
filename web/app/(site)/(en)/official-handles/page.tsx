import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["official-handles"].title.en,
  description: trustPages["official-handles"].description.en,
};

export default function Page() {
  return <TrustView locale="en" page="official-handles" />;
}
