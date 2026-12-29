import { TermsView, terms } from "@/components/views/terms";

export const metadata = { title: terms.title.hinglish, description: terms.description.hinglish };

export default function Page() {
  return <TermsView locale="hinglish" />;
}
