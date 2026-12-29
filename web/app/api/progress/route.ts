import { z } from "zod";
import type { ProgressResponse, ProgressUpdateRequest, ProgressUpdateResponse } from "@/lib/contracts";
import { enforceLimit, json, readJson, route } from "@/server/http";
import { getProgress, updateProgress } from "@/server/progress";
import { requireUser } from "@/server/session";

const body: z.ZodType<ProgressUpdateRequest> = z.object({
  lessonSlug: z.string().max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "must be a lesson slug"),
  locale: z.enum(["en", "hinglish"]),
  status: z.enum(["started", "completed"]),
});

export const GET = route({ name: "progress-read", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  return json<ProgressResponse>(await getProgress(user.id));
});

export const POST = route({ name: "progress-write-ip", max: 600, windowSeconds: 60 }, async (req) => {
  const user = await requireUser(req.headers);
  await enforceLimit({ name: "progress-write", max: 60, windowSeconds: 60 }, `user:${user.id}`);
  return json<ProgressUpdateResponse>(await updateProgress(user.id, await readJson(req, body)));
});
