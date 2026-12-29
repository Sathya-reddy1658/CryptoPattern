import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["terms"].title.hinglish,
  description: trustPages["terms"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="terms" />;
}
