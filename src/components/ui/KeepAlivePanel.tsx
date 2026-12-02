/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useState } from 'react';
import { Loader2 } from 'lucide-react';

export const PanelFallback: React.FC<{ label?: string }> = ({ label = 'Cargando módulo...' }) => (
  <div className="w-full flex flex-col items-center justify-center gap-3 py-24 text-gray-400 dark:text-zinc-500">
    <Loader2 className="w-6 h-6 animate-spin" />
    <span className="text-xs font-semibold">{label}</span>
  </div>
);

interface KeepAlivePanelProps {
  active: boolean;
  /** CSS display used while visible. */
  display?: 'block' | 'flex';
  className?: string;
  children: React.ReactNode;
}

/**
 * Mounts its children the first time the panel becomes active and then keeps them
 * mounted (hidden) so internal state such as chats or drafts survives tab changes.
 * Panels never opened are never rendered, so the initial load stays light.
 */
export const KeepAlivePanel: React.FC<KeepAlivePanelProps> = ({ active, display = 'block', className, children }) => {
  const [hasBeenActive, setHasBeenActive] = useState(active);
  if (active && !hasBeenActive) setHasBeenActive(true);
  if (!hasBeenActive) return null;

  return (
    <div style={{ display: active ? display : 'none' }} className={className}>
      <Suspense fallback={<PanelFallback />}>{children}</Suspense>
    </div>
  );
};
