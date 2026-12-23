import React from 'react';
import { Coffee } from 'lucide-react';
import type { Language } from '../../game/types';
import { getMessages } from '../../i18n/messages';

const AUTHOR_URL = 'https://norkadev.github.io/norkadev/';
const AUTHOR_NAME = 'norkadev';

interface AppFooterProps {
  language: Language;
}

export const AppFooter: React.FC<AppFooterProps> = ({ language }) => {
  const { footerPrefix, supportKofi } = getMessages(language).common;

  return (
    <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
        <span>
          {footerPrefix}
          <a
            className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200"
            href={AUTHOR_URL}
          >
            {AUTHOR_NAME}
          </a>
        </span>
        <a
          href="https://ko-fi.com/norkadev"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#ff716d] px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-[#ff918e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          <Coffee size={18} aria-hidden="true" />
          {supportKofi}
        </a>
      </div>
    </footer>
  );
};
