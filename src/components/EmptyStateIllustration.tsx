/**
 * Hand-crafted monochrome linear SVG illustration for empty feed / empty match states.
 * Palette: Deep Teal primary + neutral stone gray strokes via design tokens.
 */

export function EmptyStateIllustration() {
  return (
    <svg
      width="128"
      height="84"
      viewBox="0 0 128 84"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Subtle architectural baseline */}
      <line
        x1="12"
        y1="72"
        x2="116"
        y2="72"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Left ghost report card */}
      <rect
        x="18"
        y="24"
        width="38"
        height="40"
        rx="6"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <line
        x1="25"
        y1="35"
        x2="45"
        y2="35"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="25"
        y1="43"
        x2="49"
        y2="43"
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="25"
        y1="51"
        x2="39"
        y2="51"
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Right ghost report card */}
      <rect
        x="72"
        y="20"
        width="38"
        height="44"
        rx="6"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <line
        x1="79"
        y1="32"
        x2="98"
        y2="32"
        stroke="var(--color-border-strong)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="79"
        y1="40"
        x2="103"
        y2="40"
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="79"
        y1="48"
        x2="93"
        y2="48"
        stroke="var(--color-border)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Center calm Deep Teal inspection loupe */}
      <circle
        cx="62"
        cy="38"
        r="16"
        fill="var(--color-bg-card)"
        stroke="var(--color-primary-text)"
        strokeWidth="1.5"
      />
      {/* Quiet scanning crosshairs inside lens */}
      <path
        d="M62 32V34.5M62 41.5V44M56 38H58.5M65.5 38H68"
        stroke="var(--color-primary-text)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="62" cy="38" r="1.5" fill="var(--color-primary-text)" />

      {/* Magnifier handle */}
      <line
        x1="73.5"
        y1="49.5"
        x2="83"
        y2="59"
        stroke="var(--color-primary-text)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
