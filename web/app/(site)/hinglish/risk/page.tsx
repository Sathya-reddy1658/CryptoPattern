import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["risk"].title.hinglish,
  description: trustPages["risk"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="risk" />;
}
