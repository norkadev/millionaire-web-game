import React from 'react';
import type { Language } from '../../game/types';
import { getMessages } from '../../i18n/messages';

const AUTHOR_URL = 'https://norkadev.github.io/norkadev/';
const AUTHOR_NAME = 'norkadev';

interface AppFooterProps {
  language: Language;
}

export const AppFooter: React.FC<AppFooterProps> = ({ language }) => {
  const { footerPrefix } = getMessages(language).common;

  return (
    <footer className="mx-auto w-full max-w-7xl border-t border-slate-900/8 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8 dark:border-white/8 dark:text-slate-400">
      {footerPrefix}
      <a
        className="underline underline-offset-2 hover:text-slate-700 dark:hover:text-slate-200"
        href={AUTHOR_URL}
      >
        {AUTHOR_NAME}
      </a>
    </footer>
  );
};
