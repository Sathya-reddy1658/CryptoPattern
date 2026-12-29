import { z } from "zod";
import type { ProLessonResponse } from "@/lib/contracts";
import { proRequired } from "@/server/billing/access";
import { HttpError, json, parse, route } from "@/server/http";
import { readProLesson } from "@/server/lessons/pro";

const query = z.object({ locale: z.enum(["en", "hinglish"]) });

export const GET = route(
  { name: "pro-lesson", max: 300, windowSeconds: 60 },
  async (req, ctx: { params: Promise<{ slug: string }> }) => {
    const { locale } = parse(query, Object.fromEntries(new URL(req.url).searchParams));
    const found = await readProLesson(req.headers, (await ctx.params).slug, locale);
    if (found.access === "signed-out") throw new HttpError(401, "UNAUTHENTICATED", "Please sign in.");
    if (found.access === "pro-required") throw proRequired();
    if (found.access === "missing") throw new HttpError(404, "NOT_FOUND", "This lesson does not exist.");
    return json<ProLessonResponse>(found.lesson);
  },
);
