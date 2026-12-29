import { TermsView, terms } from "@/components/views/terms";

export const metadata = { title: terms.title.en, description: terms.description.en };

export default function Page() {
  return <TermsView locale="en" />;
}
