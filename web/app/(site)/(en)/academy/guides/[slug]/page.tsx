import type { Metadata } from "next";
import { GuideView } from "@/components/views/library";
import { docMetadata, docParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => docParams("en", ["guides", "safety"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return docMetadata("en", ["guides", "safety"], (await params).slug);
}

export default async function Page({ params }: Props) {
  return <GuideView locale="en" slug={(await params).slug} />;
}
