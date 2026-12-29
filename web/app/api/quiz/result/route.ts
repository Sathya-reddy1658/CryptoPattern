import { z } from "zod";
import type { QuizResultRequest, QuizResultResponse } from "@/lib/contracts";
import { enforceLimit, json, readJson, route } from "@/server/http";
import { saveQuizResult } from "@/server/progress";
import { getUser } from "@/server/session";

const id = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/, "use letters, digits, - and _ (80 at most)");
const body: z.ZodType<QuizResultRequest> = z.object({
  quizId: id,
  outcome: id,
  answers: z.record(id, id).refine((a) => Object.keys(a).length <= 50, "at most 50 answers"),
});

export const POST = route({ name: "quiz-ip", max: 300, windowSeconds: 60 }, async (req) => {
  const result = await readJson(req, body);
  const user = await getUser(req.headers);
  if (!user) return json<QuizResultResponse>({ saved: false });
  await enforceLimit({ name: "quiz", max: 30, windowSeconds: 60 }, `user:${user.id}`);
  await saveQuizResult(user.id, result);
  return json<QuizResultResponse>({ saved: true });
});
