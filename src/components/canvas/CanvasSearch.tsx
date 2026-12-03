import { useCallback, useEffect, useState } from 'react';
import { CanvasSearchBar } from './CanvasSearchBar';
import { isEditableTarget, isSearchShortcut } from '../../utils/canvasSearch';

function isSearchInput(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.hasAttribute('data-canvas-search');
}

/**
 * Global canvas search: Ctrl/Cmd+F opens the search bar unless the user is typing in
 * another text field (chat input, settings...), where the browser's find stays available.
 */
export function CanvasSearch() {
  const [open, setOpen] = useState(false);
  const [focusSignal, setFocusSignal] = useState(0);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (isSearchShortcut(e)) {
        const target = e.target as HTMLElement | null;
        if (isEditableTarget(target) && !isSearchInput(target)) return;
        e.preventDefault();
        setOpen(true);
        setFocusSignal((n) => n + 1);
        return;
      }
      if (e.key === 'Escape' && open && !isEditableTarget(e.target as HTMLElement | null)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (!open) return null;
  return <CanvasSearchBar focusSignal={focusSignal} onClose={close} />;
}
