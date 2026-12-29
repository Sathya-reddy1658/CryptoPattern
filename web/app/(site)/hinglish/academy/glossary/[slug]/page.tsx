import type { Metadata } from "next";
import { WordView } from "@/components/views/glossary";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("hinglish", ["glossary"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("hinglish", ["glossary"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <WordView locale="hinglish" slug={(await params).slug} />;
}
