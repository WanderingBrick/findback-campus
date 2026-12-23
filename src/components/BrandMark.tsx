/**
 * Custom hand-crafted geometric SVG brand mark for FindBack Campus.
 * Concept: Magnifying glass framing a campus location pin on a Deep Teal square.
 */

interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 28 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
      {/* Magnifying lens */}
      <circle cx="14.5" cy="14.5" r="7.5" stroke="#FFFFFF" strokeWidth="1.75" />
      {/* Handle */}
      <line
        x1="20"
        y1="20"
        x2="25"
        y2="25"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Campus location pin inside lens */}
      <path
        d="M14.5 19.2C14.5 19.2 18 16.1 18 13.5C18 11.567 16.433 10 14.5 10C12.567 10 11 11.567 11 13.5C11 16.1 14.5 19.2 14.5 19.2Z"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="14.5" cy="13.5" r="1.2" fill="#FFFFFF" />
    </svg>
  );
}
