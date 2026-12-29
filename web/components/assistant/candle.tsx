/** The helper: a small gold candle. It sleeps until someone comes near, blinks, and thinks with its wick. */
export function CandleFace({ awake, thinking = false, className = "" }: { awake: boolean; thinking?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden className={`candle ${awake ? "candle-awake" : ""} ${thinking ? "candle-thinking" : ""} ${className}`}>
      <defs>
        <linearGradient id="candle-front" x1="0" x2="1">
          <stop offset="0" stopColor="#ffe9a8" />
          <stop offset=".55" stopColor="#ffc53d" />
          <stop offset="1" stopColor="#d98a12" />
        </linearGradient>
      </defs>
      <path className="candle-wick" d="M22 3h4v13h-4zM22 52h4v9h-4z" fill="#ffd977" />
      <path d="M36 14l6-4v36l-6 6z" fill="#9a5c08" />
      <path d="M8 14l6-4h28l-6 4z" fill="#fff3cc" />
      <path d="M8 14h28v38H8z" fill="url(#candle-front)" />
      <g className="candle-open" fill="#1d1000">
        <rect x="14" y="26" width="5" height="9" rx="2.5" />
        <rect x="25" y="26" width="5" height="9" rx="2.5" />
        <rect x="15.5" y="27.5" width="1.8" height="2.6" rx=".9" fill="#fff" />
        <rect x="26.5" y="27.5" width="1.8" height="2.6" rx=".9" fill="#fff" />
      </g>
      <path className="candle-shut" d="M13 32q3.500 2.500 7 0M24 32q3.500 2.500 7 0" stroke="#1d1000" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M19 41q3 2.500 6 0" stroke="#1d1000" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
