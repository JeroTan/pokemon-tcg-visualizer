export function Wordmark() {
  return (
    <span className="wordmark min-w-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        className="shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="14"
          cy="14"
          r="12"
          fill="var(--blue-600)"
          stroke="var(--ink)"
          strokeWidth="3"
        />
        <path d="M2 14h24" stroke="var(--ink)" strokeWidth="3" />
        <circle
          cx="14"
          cy="14"
          r="4"
          fill="var(--accent)"
          stroke="var(--ink)"
          strokeWidth="3"
        />
      </svg>
      <span className="min-w-0 truncate">
        POKÉ·TCG<span className="wordmark-subtitle"> VISUALIZER</span>
      </span>
    </span>
  );
}
