/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useId } from "react";

/**
 * Фірмовий знак «Є кому»: squircle-плитка #0137FC з куполним світлом,
 * 1.5px внутрішньою світловою гранню та об'ємним матово-білим будиночком
 * з наскрізною аркою дверей.
 */
export function BrandMark({ size = 56, className = "" }: { size?: number; className?: string }) {
  const raw = useId().replace(/:/g, "");
  const id = (n: string) => `${raw}-${n}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Є кому"
      className={className}
    >
      <defs>
        <radialGradient id={id("dome")} cx="50%" cy="0%" r="85%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("depth")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="60%" stopColor="#001A8C" stopOpacity="0" />
          <stop offset="100%" stopColor="#001A8C" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="70%" stopColor="#7DD3FC" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id={id("house")} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D6E2FF" />
        </linearGradient>
        <linearGradient id={id("arch")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00137A" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#00137A" stopOpacity="0" />
        </linearGradient>
        <filter id={id("float")} x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#00105C" floodOpacity="0.45" />
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#00105C" floodOpacity="0.3" />
        </filter>
      </defs>

      {/* squircle tile */}
      <path
        d="M60 0C104 0 120 16 120 60s-16 60-60 60S0 104 0 60 16 0 60 0Z"
        fill="#0137FC"
      />
      <path d="M60 0C104 0 120 16 120 60s-16 60-60 60S0 104 0 60 16 0 60 0Z" fill={`url(#${id("dome")})`} />
      <path d="M60 0C104 0 120 16 120 60s-16 60-60 60S0 104 0 60 16 0 60 0Z" fill={`url(#${id("depth")})`} />
      {/* 1.5px inner light rim */}
      <path
        d="M60 0.75C103.4 0.75 119.25 16.6 119.25 60S103.4 119.25 60 119.25 0.75 103.4 0.75 60 16.6 0.75 60 0.75Z"
        fill="none"
        stroke={`url(#${id("rim")})`}
        strokeWidth="1.5"
      />

      {/* sculpted frosted-white house, optically shifted down */}
      <g filter={`url(#${id("float")})`} transform="translate(0 3)">
        <path
          fillRule="evenodd"
          fill={`url(#${id("house")})`}
          stroke={`url(#${id("house")})`}
          strokeWidth="3"
          strokeLinejoin="round"
          d="M60 29 L91 56 L82 56 L82 87 L38 87 L38 56 L29 56 Z M52 87 L52 73 A8 8 0 0 1 68 73 L68 87 Z"
        />
        {/* inner shading along the arch vault */}
        <path d="M53.6 87 L53.6 73 A6.4 6.4 0 0 1 66.4 73 L66.4 87 Z" fill={`url(#${id("arch")})`} />
        {/* crisp 1px highlight along the roof slopes */}
        <path
          d="M31.5 54.6 L60 29.8 L88.5 54.6"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
      </g>
    </svg>
  );
}
