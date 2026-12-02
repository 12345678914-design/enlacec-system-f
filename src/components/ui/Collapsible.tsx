/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';

interface CollapsibleProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  /** Extra controls rendered on the right side of the header (do not toggle). */
  actions?: React.ReactNode;
  defaultOpen?: boolean;
  /** When provided, the open/closed state is remembered in localStorage. */
  storageKey?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Card whose body can be folded away. Content is only mounted while open, which keeps
 * the page short and avoids rendering heavy widgets nobody is looking at.
 */
export const Collapsible: React.FC<CollapsibleProps> = ({
  title,
  subtitle,
  icon,
  actions,
  defaultOpen = false,
  storageKey,
  className = '',
  children,
}) => {
  const [open, setOpen] = useState<boolean>(() => {
    if (!storageKey) return defaultOpen;
    try {
      const stored = localStorage.getItem(storageKey);
      return stored === null ? defaultOpen : stored === 'true';
    } catch {
      return defaultOpen;
    }
  });

  const toggle = () => {
    setOpen(prev => {
      const next = !prev;
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  };

  return (
    <section className={`bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 shadow-sm overflow-hidden ${className}`}>
      <div className="flex items-center gap-3 px-5 py-4">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer group"
        >
          {icon && (
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 shrink-0">
              {icon}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-gray-850 dark:text-zinc-200 leading-tight truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5 truncate">{subtitle}</p>}
          </div>
          <ChevronDown
            className={`w-4 h-4 text-gray-400 group-hover:text-gray-700 dark:group-hover:text-zinc-200 transition-transform duration-200 shrink-0 ${open ? 'rotate-180' : ''}`}
          />
        </button>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-1 border-t border-gray-100 dark:border-zinc-800/80">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
