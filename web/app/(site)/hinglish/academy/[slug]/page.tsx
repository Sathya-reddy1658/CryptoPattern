import type { Metadata } from "next";
import { LessonView } from "@/components/views/academy";
import { lessonMetadata } from "@/lib/seo";
import { lessonParams } from "@/lib/ui/lesson-meta";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => lessonParams("hinglish");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return lessonMetadata("hinglish", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <LessonView locale="hinglish" slug={(await params).slug} />;
}
