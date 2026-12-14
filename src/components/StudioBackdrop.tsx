import React from 'react';

export const StudioBackdrop: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Dark mode architectural quiz-show studio backdrop */}
      <img
        src="/src/assets/images/studio_backdrop_1797246830237.jpg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 hidden h-full w-full object-cover object-center opacity-60 dark:block"
      />
      {/* Deep midnight navy contrast scrim for crisp WCAG AA legibility */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(16, 30, 56, 0.28) 0%, rgba(5, 11, 22, 0.80) 62%, rgba(4, 8, 17, 0.94) 100%)',
        }}
      />
      {/* Light mode warm editorial paper canvas */}
      <div
        className="absolute inset-0 block dark:hidden"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, #ffffff 0%, #f4f1ea 60%, #ebe5d9 100%)',
        }}
      />
    </div>
  );
};
