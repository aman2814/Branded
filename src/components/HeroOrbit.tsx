import { ReactNode } from 'react';

interface HeroOrbitProps {
  children: ReactNode;
  isLocked?: boolean;
}

const DIAL_TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

export function HeroOrbit({ children, isLocked = false }: HeroOrbitProps) {
  return (
    <div className="relative mx-auto flex min-h-[260px] w-full max-w-[440px] items-center justify-center sm:min-h-[300px]">
      {/* Soft drifting color auras */}
      <div
        aria-hidden="true"
        className={`animate-aura-a pointer-events-none absolute h-52 w-52 rounded-full blur-3xl sm:h-60 sm:w-60 ${
          isLocked ? 'bg-[#FDE68A]' : 'bg-[#99F6E4]'
        }`}
      />
      <div
        aria-hidden="true"
        className={`animate-aura-b pointer-events-none absolute h-52 w-52 rounded-full blur-3xl sm:h-60 sm:w-60 ${
          isLocked ? 'bg-[#BAE6FD]' : 'bg-[#BAE6FD]'
        }`}
      />

      {/* Precision chronograph & dual-orbit SVG */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <svg
          viewBox="0 0 360 360"
          className="h-[268px] w-[268px] overflow-visible sm:h-[316px] sm:w-[316px]"
          fill="none"
        >
          <defs>
            <linearGradient id="orbitGradA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0F766E" stopOpacity="0.48" />
              <stop offset="50%" stopColor="#0284C7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0.32" />
            </linearGradient>
            <linearGradient id="orbitGradB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.28" />
            </linearGradient>
          </defs>

          {/* Outer rotating dial with fine architectural ticks */}
          <g
            className="animate-orbit-slow"
            style={{ transformOrigin: '180px 180px' }}
          >
            <circle
              cx="180"
              cy="180"
              r="152"
              stroke="url(#orbitGradA)"
              strokeWidth="1"
              strokeDasharray="6 8"
            />
            {DIAL_TICKS.map((deg) => {
              const isMajor = deg % 90 === 0;
              return (
                <line
                  key={deg}
                  x1="180"
                  y1={isMajor ? '14' : '19'}
                  x2="180"
                  y2={isMajor ? '24' : '24'}
                  stroke={isMajor ? '#0F766E' : '#CBD5E1'}
                  strokeOpacity={isMajor ? 0.65 : 0.8}
                  strokeWidth={isMajor ? 1.5 : 1}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 180 180)`}
                />
              );
            })}
            {/* Orbiting teal node */}
            <circle cx="180" cy="28" r="5" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2" />
            {/* Orbiting amber accent dot */}
            <circle cx="332" cy="180" r="3.5" fill="#D97706" />
          </g>

          {/* Inner counter-rotating ring with soft tilted ellipse accent */}
          <g
            className="animate-orbit-reverse"
            style={{ transformOrigin: '180px 180px' }}
          >
            <circle
              cx="180"
              cy="180"
              r="122"
              stroke="url(#orbitGradB)"
              strokeWidth="1"
            />
            {/* Tilted orbital ellipse */}
            <ellipse
              cx="180"
              cy="180"
              rx="144"
              ry="96"
              stroke="#0284C7"
              strokeOpacity="0.18"
              strokeWidth="1"
              transform="rotate(-22 180 180)"
            />
            {/* Orbiting cobalt node */}
            <circle cx="180" cy="58" r="4.5" fill="#0284C7" />
            {/* Orbiting emerald dot */}
            <circle cx="58" cy="180" r="3" fill="#10B981" />
          </g>
        </svg>
      </div>

      {/* Giant Counter Content (subtle optical left nudge for tight tracking) */}
      <div className="relative z-10 -translate-x-1.5">{children}</div>
    </div>
  );
}
