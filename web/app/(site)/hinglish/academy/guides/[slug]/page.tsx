import type { Metadata } from "next";
import { GuideView } from "@/components/views/library";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("hinglish", ["guides", "safety"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("hinglish", ["guides", "safety"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <GuideView locale="hinglish" slug={(await params).slug} />;
}
