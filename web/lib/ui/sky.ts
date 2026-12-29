/** The eight skies of the climb, from 3 am in the street to the sun above the clouds. Used by the page and by the 3D. */
export interface Sky {
  /** Light of the level, and the lighter tone that is safe for words. */
  room: string;
  room2: string;
  /** Top, middle and horizon. Text sits on the first two, so they stay dark. */
  top: string;
  mid: string;
  low: string;
}
export const skies: Sky[] = [
  { room: "#5a74ff", room2: "#b7c4ff", top: "#04050b", mid: "#090d24", low: "#1c2a78" },
  { room: "#2ba6ff", room2: "#a9e1ff", top: "#040811", mid: "#08182e", low: "#125a94" },
  { room: "#8f63ff", room2: "#d5c5ff", top: "#070612", mid: "#150f38", low: "#4a2da6" },
  { room: "#dc55d2", room2: "#ffbff5", top: "#09050f", mid: "#230c31", low: "#852279" },
  { room: "#ff7a5c", room2: "#ffc7b4", top: "#0c060d", mid: "#2f0f24", low: "#b83c4a" },
  { room: "#ff8a1f", room2: "#ffd39a", top: "#0e0709", mid: "#38160f", low: "#d9641a" },
  { room: "#e3a51f", room2: "#ffe08a", top: "#100a06", mid: "#3b210a", low: "#e09a22" },
  { room: "#ffd25e", room2: "#fff0c2", top: "#150c05", mid: "#4a2a0a", low: "#ffbf3f" },
];
export const skyOf = (level: number): Sky => skies[Math.min(skies.length, Math.max(1, level)) - 1];
/** CSS variables for anything that stands under this sky. */
export const skyVars = (level: number) => {
  const s = skyOf(level);
  return { "--room": s.room, "--room-2": s.room2, "--sky-top": s.top, "--sky-mid": s.mid, "--sky-low": s.low } as React.CSSProperties;
};
