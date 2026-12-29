import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["method"].title.hinglish,
  description: trustPages["method"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="method" />;
}
