import { Link } from "react-router-dom";

interface LogoProps {
  compact?: boolean;
  to?: string;
}

export function Logo({ compact = false, to = "/" }: LogoProps) {
  return (
    <Link
      to={to}
      aria-label="ScopeGuard Lite Home"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        fontWeight: 700,
        fontSize: "1.05rem",
        color: "var(--color-navy)",
        letterSpacing: "-0.02em",
      }}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="14" fill="#2563EB" />
        <path
          d="M32 12L48 18.5V31.5C48 41.8 41.1 50.6 32 53C22.9 50.6 16 41.8 16 31.5V18.5L32 12Z"
          fill="#FFFFFF"
          fillOpacity="0.16"
          stroke="#FFFFFF"
          strokeWidth="2.75"
          strokeLinejoin="round"
        />
        <path
          d="M24.5 32.5L29.5 37.5L40 26.5"
          stroke="#FFFFFF"
          strokeWidth="3.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span>
          ScopeGuard <span style={{ color: "var(--color-primary)", fontWeight: 600 }}>Lite</span>
        </span>
      )}
    </Link>
  );
}
