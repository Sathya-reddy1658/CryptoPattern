import type { SignalDirection, SignalTab } from "@/lib/contracts";
import type { BoardCopy } from "./board-card";

/** The words of the signals page. The board itself is in tower/control-room.tsx. */
export interface BoardWords extends BoardCopy {
  checked: string;
  tabs: Record<SignalTab, string>;
  directions: Record<SignalDirection, string>;
  loadMore: string;
  noMatch: { title: string; text: string; button: string };
  quiet: { title: string; text: string };
}
