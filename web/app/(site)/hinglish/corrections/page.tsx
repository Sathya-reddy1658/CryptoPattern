import { TrustView, trustPages } from "@/components/views/trust";

export const metadata = {
  title: trustPages["corrections"].title.hinglish,
  description: trustPages["corrections"].description.hinglish,
};

export default function Page() {
  return <TrustView locale="hinglish" page="corrections" />;
}
