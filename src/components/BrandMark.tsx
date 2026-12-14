import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Custom geometric broadcast emblem: beveled studio diamond framing `{ }` braces.
 * Replaces generic sparkle/AI icons with a domain-native mark for technical interviews.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'h-8 w-8' }) => {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <polygon
        points="20,2 38,20 20,38 2,20"
        className="fill-amber-600/15 stroke-amber-600 dark:fill-amber-400/15 dark:stroke-amber-400"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon
        points="20,7 33,20 20,33 7,20"
        className="stroke-amber-700/40 dark:stroke-amber-300/35"
        strokeWidth="1"
      />
      <path
        d="M16.5 13.5C14.8 13.5 14 14.3 14 16V17.8C14 18.9 13.3 19.6 12.2 20C13.3 20.4 14 21.1 14 22.2V24C14 25.7 14.8 26.5 16.5 26.5"
        className="stroke-slate-900 dark:stroke-amber-200"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 13.5C25.2 13.5 26 14.3 26 16V17.8C26 18.9 26.7 19.6 27.8 20C26.7 20.4 26 21.1 26 22.2V24C26 25.7 25.2 26.5 23.5 26.5"
        className="stroke-slate-900 dark:stroke-amber-200"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
