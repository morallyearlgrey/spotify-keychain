export function SpotifyIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="11" />
      <g fill="none" stroke="var(--spotify-line, #fff)" strokeLinecap="round">
        <path d="M5.8 9c4.8-1.5 8.4-1.1 12.3 1" strokeWidth="1.8" />
        <path d="M6.5 12.3c3.8-1.2 7.2-.8 10.6 1" strokeWidth="1.6" />
        <path d="M7.3 15.5c3-.8 5.6-.5 8.4.8" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
