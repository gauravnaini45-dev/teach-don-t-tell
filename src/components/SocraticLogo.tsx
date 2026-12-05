import { useId } from 'react';
import { motion } from 'motion/react';

interface SocraticLogoProps {
  size?: number;
  interactive?: boolean;
}

/**
 * Bespoke geometric brand mark for SocraticLab:
 * Left/right boundary brackets framing a central Binary Search midpoint diamond.
 */
export function SocraticLogo({
  size = 30,
  interactive = false,
}: SocraticLogoProps) {
  const uid = useId();
  const bgId = `sl-bg-${uid}`;
  const midId = `sl-mid-${uid}`;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
      whileHover={interactive ? { scale: 1.06 } : undefined}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
    >
      <defs>
        <linearGradient
          id={bgId}
          x1="2"
          y1="2"
          x2="34"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient
          id={midId}
          x1="18"
          y1="6"
          x2="18"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      <rect width="36" height="36" rx="9" fill={`url(#${bgId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="8.25"
        stroke="white"
        strokeOpacity="0.12"
        strokeWidth="1.5"
      />

      {/* Left low boundary bracket */}
      <path
        d="M11 12.5L7.5 18L11 23.5"
        stroke="#94A3B8"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right high boundary bracket */}
      <path
        d="M25 12.5L28.5 18L25 23.5"
        stroke="#38BDF8"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Central midpoint axis & discovery node */}
      <line
        x1="18"
        y1="7.5"
        x2="18"
        y2="12.5"
        stroke={`url(#${midId})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="18"
        y1="23.5"
        x2="18"
        y2="28.5"
        stroke={`url(#${midId})`}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="14.2"
        y="14.2"
        width="7.6"
        height="7.6"
        rx="2"
        transform="rotate(45 18 18)"
        fill={`url(#${midId})`}
      />
      <circle cx="18" cy="18" r="2" fill="#F8FAFC" />
    </motion.svg>
  );
}
