import { createCandles } from "@/lib/paper/candles";
import { fetchCandles } from "../market/exchange";

/** Shared by everyone this server looks after. */
export const { source: paperSource, clear: clearCandleBlocks } = createCandles(fetchCandles);
