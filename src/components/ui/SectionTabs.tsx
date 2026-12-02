/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface SectionTabItem<T extends string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: number | string;
}

interface SectionTabsProps<T extends string> {
  items: SectionTabItem<NoInfer<T>>[];
  value: T;
  onChange: (id: NoInfer<T>) => void;
  className?: string;
}

/**
 * Segmented in-page navigation used to split long settings/detail pages into sub-pages.
 * Scrolls horizontally on small screens instead of wrapping.
 */
export function SectionTabs<T extends string>({ items, value, onChange, className = '' }: SectionTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={`flex gap-1 p-1 bg-gray-100/80 dark:bg-zinc-900/80 border border-gray-200/60 dark:border-zinc-800 rounded-2xl overflow-x-auto scrollbar-none ${className}`}
    >
      {items.map(item => {
        const Icon = item.icon;
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              active
                ? 'bg-white dark:bg-zinc-800 text-indigo-700 dark:text-cyan-300 shadow-sm'
                : 'text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 hover:bg-white/50 dark:hover:bg-zinc-800/50'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== 0 && item.badge !== '' && (
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-500 text-white leading-none">{item.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
