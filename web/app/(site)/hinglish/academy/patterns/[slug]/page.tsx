import type { Metadata } from "next";
import { PatternView } from "@/components/views/patterns";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("hinglish", ["patterns"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("hinglish", ["patterns"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <PatternView locale="hinglish" slug={(await params).slug} />;
}
