import type { GameRoundResponse } from "@/lib/contracts";
import { startRound } from "@/server/game";
import { json, route } from "@/server/http";
import { getUser } from "@/server/session";

export const GET = route({ name: "game-round", max: 120, windowSeconds: 60 }, async (req) => {
  const user = await getUser(req.headers);
  return json<GameRoundResponse>(await startRound(user?.id ?? null));
});
