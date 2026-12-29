import type { Metadata } from "next";
import { WordView } from "@/components/views/glossary";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("en", ["glossary"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("en", ["glossary"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <WordView locale="en" slug={(await params).slug} />;
}
