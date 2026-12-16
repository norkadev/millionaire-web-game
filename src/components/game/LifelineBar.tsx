import React from 'react';
import { Lightbulb, Percent, Users } from 'lucide-react';
import type { Language, LifelineState } from '../../game/types';
import { getMessages } from '../../i18n/messages';

interface LifelineButtonProps {
  label: string;
  icon: React.ReactNode;
  used: boolean;
  disabled: boolean;
  onClick: () => void;
}

const LifelineButton: React.FC<LifelineButtonProps> = ({
  label,
  icon,
  used,
  disabled,
  onClick,
}) => (
  <button
    type="button"
    disabled={used || disabled}
    onClick={onClick}
    aria-pressed={used}
    className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
      used
        ? 'cursor-not-allowed border-dashed border-slate-900/12 bg-slate-200/50 text-slate-400 line-through dark:border-white/12 dark:bg-slate-900/40 dark:text-slate-600'
        : disabled
          ? 'cursor-default border-slate-900/10 bg-white/55 text-slate-500 dark:border-white/10 dark:bg-[#091426]/60 dark:text-slate-500'
          : 'cursor-pointer border-amber-600/35 bg-white/90 text-slate-900 hover:border-amber-600 hover:bg-amber-50 dark:border-amber-400/35 dark:bg-[#0c1a30]/90 dark:text-amber-200 dark:hover:border-amber-400 dark:hover:bg-amber-400/15'
    }`}
  >
    {icon}
    <span className="whitespace-nowrap">{label}</span>
  </button>
);

interface LifelineBarProps {
  lifelines: LifelineState;
  disabled: boolean;
  language: Language;
  variant: 'mobile' | 'desktop';
  onUseFiftyFifty: () => void;
  onUseHint: () => void;
  onUseAudience: () => void;
}

export const LifelineBar: React.FC<LifelineBarProps> = ({
  lifelines,
  disabled,
  language,
  variant,
  onUseFiftyFifty,
  onUseHint,
  onUseAudience,
}) => {
  const msg = getMessages(language).game;
  const gridClass = variant === 'mobile' ? 'grid grid-cols-3 gap-2.5 lg:hidden' : 'grid grid-cols-3 gap-2';

  return (
    <div className={gridClass}>
      <LifelineButton
        label="50:50"
        icon={<Percent className="h-4 w-4" />}
        used={lifelines.fiftyFifty}
        disabled={disabled}
        onClick={onUseFiftyFifty}
      />
      <LifelineButton
        label={msg.hint}
        icon={<Lightbulb className="h-4 w-4" />}
        used={lifelines.hint}
        disabled={disabled}
        onClick={onUseHint}
      />
      <LifelineButton
        label={variant === 'mobile' ? msg.audienceMobile : msg.audienceDesktop}
        icon={<Users className="h-4 w-4" />}
        used={lifelines.audience}
        disabled={disabled}
        onClick={onUseAudience}
      />
    </div>
  );
};
