/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/** Renders **bold**, *italic* and `code` spans inside a single line. */
const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${i++}`;
    if (token.startsWith('**')) {
      nodes.push(
        <strong key={key} className="font-extrabold text-gray-850 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={key} className="px-1 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 font-mono text-[11px]">
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
};

/**
 * Small, dependency-free markdown renderer for AI generated summaries.
 * Supports headings (# to ####), bullet and numbered lists, horizontal rules and inline emphasis.
 */
export const MarkdownLite: React.FC<{ text: string }> = ({ text }) => {
  if (!text) return null;
  const lines = text.split('\n');

  return (
    <>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        const key = `md-${i}`;
        if (!trimmed) return <div key={key} className="h-1.5" />;

        if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
          return <hr key={key} className="my-3 border-gray-200/70 dark:border-zinc-800" />;
        }

        const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
          const level = heading[1].length;
          const content = renderInline(heading[2], key);
          if (level <= 2) {
            return (
              <h3 key={key} className="text-sm font-extrabold text-gray-850 dark:text-zinc-200 mt-4 mb-2 first:mt-0 tracking-tight border-b border-gray-100 dark:border-zinc-800 pb-1">
                {content}
              </h3>
            );
          }
          return (
            <h4 key={key} className="text-xs font-black text-indigo-700 dark:text-cyan-400 mt-3 mb-1 first:mt-0 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1 h-3 rounded-full bg-indigo-500 dark:bg-cyan-400 shrink-0" />
              <span>{content}</span>
            </h4>
          );
        }

        const bullet = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bullet) {
          return (
            <div key={key} className="flex gap-2 pl-1 text-xs text-gray-650 dark:text-zinc-350 leading-relaxed py-0.5">
              <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-cyan-500 shrink-0" />
              <span>{renderInline(bullet[1], key)}</span>
            </div>
          );
        }

        const numbered = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
        if (numbered) {
          return (
            <div key={key} className="flex gap-2 pl-1 text-xs text-gray-650 dark:text-zinc-350 leading-relaxed py-0.5">
              <span className="font-black text-indigo-600 dark:text-cyan-400 shrink-0 min-w-[1rem]">{numbered[1]}.</span>
              <span>{renderInline(numbered[2], key)}</span>
            </div>
          );
        }

        return (
          <p key={key} className="text-xs text-gray-650 dark:text-zinc-350 leading-relaxed py-0.5">
            {renderInline(trimmed, key)}
          </p>
        );
      })}
    </>
  );
};
