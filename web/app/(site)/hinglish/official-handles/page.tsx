import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["official-handles"].title.hinglish,
  description: trustPages["official-handles"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="official-handles" />;
}
