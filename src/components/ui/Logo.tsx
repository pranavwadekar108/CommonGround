import React from 'react';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
  compact?: boolean;
}

export const CommonGroundLogo: React.FC<LogoProps> = ({
  size = 32,
  showWordmark = true,
  showTagline = false,
  inverted = false,
  compact = false,
}) => {
  // Architectural interlocking geometric mark matching the CommonGround brand emblem
  const leftNavy = inverted ? '#F8FAFC' : '#0B1733';
  const leftNavyDark = inverted ? '#E2E8F0' : '#0F1F42';
  const rightBlue = inverted ? '#60A5FA' : '#1D4ED8';
  const rightBlueBright = inverted ? '#3B82F6' : '#2563EB';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Left Navy Interlocking Architectural Wing */}
        <path
          d="M4 11.5L17.5 3.5V11.2L11.2 14.9V18.8H4V11.5Z"
          fill={leftNavy}
          className={!inverted ? 'dark:fill-[#F8FAFC]' : undefined}
        />
        <path
          d="M4 21.2H11.2V25.1L17.5 21.4V29.1L4 37V21.2Z"
          fill={leftNavyDark}
          className={!inverted ? 'dark:fill-[#CBD5E1]' : undefined}
        />
        {/* Right Royal-Blue Interlocking Wing */}
        <path
          d="M36 3.5L20 12.8V21.4H36V3.5Z"
          fill={rightBlue}
          className={!inverted ? 'dark:fill-[#3B82F6]' : undefined}
        />
        <path
          d="M24.2 23.8H33.5L24.2 29.2V23.8Z"
          fill={rightBlueBright}
          className={!inverted ? 'dark:fill-[#60A5FA]' : undefined}
        />
      </svg>
      {showWordmark && !compact && (
        <span className="inline-flex flex-col leading-none">
          <span
            className={`font-display text-lg font-bold tracking-tight whitespace-nowrap ${
              inverted ? 'text-white' : 'text-[#0B1733] dark:text-[#F8FAFC]'
            }`}
          >
            CommonGround
          </span>
          {showTagline && (
            <span
              className={`text-[10.5px] font-semibold tracking-tight mt-0.5 whitespace-nowrap ${
                inverted ? 'text-[#93C5FD]' : 'text-[#1D4ED8] dark:text-[#60A5FA]'
              }`}
            >
              Better Communities. Together.
            </span>
          )}
        </span>
      )}
    </span>
  );
};
