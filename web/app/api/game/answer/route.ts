import { z } from "zod";
import type { GameAnswerRequest, GameAnswerResponse } from "@/lib/contracts";
import { answerRound } from "@/server/game";
import { json, readJson, route } from "@/server/http";
import { getUser } from "@/server/session";

const body: z.ZodType<GameAnswerRequest> = z.object({ roundId: z.uuid(), guess: z.enum(["up", "down"]).nullable() });

export const POST = route({ name: "game-answer", max: 120, windowSeconds: 60 }, async (req) => {
  const { roundId, guess } = await readJson(req, body);
  const user = await getUser(req.headers);
  return json<GameAnswerResponse>(await answerRound(roundId, guess, user?.id ?? null));
});
