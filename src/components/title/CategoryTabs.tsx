import React from 'react';
import { Plus } from 'lucide-react';
import { CATEGORIES } from '../../game/questions';
import type { CategoryId, Language } from '../../game/types';
import { getMessages } from '../../i18n/messages';

interface CategoryTabsProps {
  selectedCategory: CategoryId;
  isCustomCategory: boolean;
  language: Language;
  onCategoryChange: (category: CategoryId) => void;
  onSelectCustomCategory: () => void;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  selectedCategory,
  isCustomCategory,
  language,
  onCategoryChange,
  onSelectCustomCategory,
}) => {
  const msg = getMessages(language).title;

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
        {msg.categoryLabel}
      </p>
      <div
        role="tablist"
        aria-label={msg.categoryGroupAria}
        className="flex flex-wrap gap-2"
      >
        {CATEGORIES.map((category) => {
          const active = !isCustomCategory && selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(category.id)}
              className={`inline-flex h-10 items-center rounded-md border px-3.5 text-xs font-semibold transition-all sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                active
                  ? 'border-amber-600 bg-amber-500 text-slate-950 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                  : 'border-slate-900/14 bg-white/80 text-slate-700 hover:border-amber-600/50 hover:text-slate-950 dark:border-white/14 dark:bg-[#091426]/85 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-slate-100'
              }`}
            >
              {category.label[language]}
            </button>
          );
        })}
        <button
          type="button"
          role="tab"
          aria-selected={isCustomCategory}
          onClick={onSelectCustomCategory}
          className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-xs font-semibold transition-all sm:text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
            isCustomCategory
              ? 'border-amber-600 bg-amber-500 text-slate-950 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
              : 'border-dashed border-amber-700/45 bg-white/80 text-amber-800 hover:border-amber-600 hover:text-slate-950 dark:border-amber-400/40 dark:bg-[#091426]/85 dark:text-amber-300 dark:hover:border-amber-400 dark:hover:text-amber-200'
          }`}
        >
          <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{msg.otherCategory}</span>
        </button>
      </div>
    </div>
  );
};
