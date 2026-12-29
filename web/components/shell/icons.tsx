/** Simple line icons. Always shown next to a word, never alone. */
const paths = {
  learn: "M4 5.5C7 4.5 10 5 12 6.5c2-1.5 5-2 8-1v13c-3-1-6-.5-8 1-2-1.5-5-2-8-1zM12 6.5v13",
  play: "M8 3v3M8 14v4M5.5 6h5v8h-5zM16 6v4M16 17v4M13.5 10h5v7h-5z",
  tools: "M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1",
  safety: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 8v5M12 16v.2",
  progress: "M4 20h16M6 16v-3M12 16V9M18 16V5",
  up: "M12 20V5M5.5 11.5L12 5l6.5 6.5",
  down: "M12 4v15M5.5 12.5L12 19l6.5-6.5",
  video: "M8 5.5v13l11-6.5z",
  share: "M12 15V4M8 7.5L12 4l4 3.5M5 12v8h14v-8",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
