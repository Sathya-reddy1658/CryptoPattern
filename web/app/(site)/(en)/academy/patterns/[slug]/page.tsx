import type { Metadata } from "next";
import { PatternView } from "@/components/views/patterns";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("en", ["patterns"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("en", ["patterns"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <PatternView locale="en" slug={(await params).slug} />;
}
