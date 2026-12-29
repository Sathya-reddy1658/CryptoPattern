/** One candle with a flame for a shoulder. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 72" className={className} aria-hidden>
      <defs>
        <linearGradient id="logo-fire" x1="0" y1="1" x2="0" y2="0">
          <stop stopColor="#ff6b1a" />
          <stop offset="1" stopColor="#ffc53d" />
        </linearGradient>
      </defs>
      <rect className="wick" x="12.4" y="0" width="3.2" height="72" fill="#ffc53d" />
      <path className="body" d="M2 26 14 14l12 12v32H2z" fill="url(#logo-fire)" />
    </svg>
  );
}

/**
 * The logo in the menu bar and on the menu key: the candle fills with fire as the page is read. CSS alone does it
 * (see .read-fill), so it costs nothing while scrolling. Browsers without scroll animations show the full candle.
 */
export function ReadingMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`read-mark ${className}`}>
      <i className="read-fill" />
    </span>
  );
}
