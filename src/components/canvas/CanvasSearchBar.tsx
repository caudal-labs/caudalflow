import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useCanvasSearch } from '../../hooks/useCanvasSearch';

interface CanvasSearchBarProps {
  /** Incremented by the parent to re-focus and select the input (e.g. Ctrl+F while open). */
  focusSignal: number;
  onClose: () => void;
}

export function CanvasSearchBar({ focusSignal, onClose }: CanvasSearchBarProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, setQuery, pending, results, activeIndex, next, previous } = useCanvasSearch();

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [focusSignal]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) previous();
      else next();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const hasQuery = query.trim().length > 0;
  const total = results.length;
  let counter = '';
  if (hasQuery && !pending) {
    counter = total > 0 ? t('search.counter', { current: activeIndex + 1, total }) : t('search.noResults');
  }

  const btnClass =
    'p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-700 disabled:opacity-40 disabled:pointer-events-none transition-colors';

  return (
    <div
      role="search"
      className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-surface-800 border border-surface-700 rounded-xl shadow-lg shadow-black/30 px-3 py-1.5 w-[min(440px,calc(100%-8rem))]"
    >
      <Search size={16} className="text-text-muted shrink-0" />
      <input
        ref={inputRef}
        data-canvas-search
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        className="flex-1 min-w-0 bg-transparent text-sm text-text-primary placeholder-text-muted focus:outline-none"
      />
      <span
        aria-live="polite"
        className={`text-xs whitespace-nowrap tabular-nums ${total === 0 ? 'text-text-muted' : 'text-text-secondary'}`}
      >
        {counter}
      </span>
      <div className="flex items-center gap-0.5 border-l border-surface-700 pl-1.5">
        <button
          type="button"
          onClick={previous}
          disabled={total === 0}
          title={t('search.previous')}
          aria-label={t('search.previous')}
          className={btnClass}
        >
          <ChevronUp size={16} />
        </button>
        <button
          type="button"
          onClick={next}
          disabled={total === 0}
          title={t('search.next')}
          aria-label={t('search.next')}
          className={btnClass}
        >
          <ChevronDown size={16} />
        </button>
        <button
          type="button"
          onClick={onClose}
          title={t('search.close')}
          aria-label={t('search.close')}
          className={btnClass}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
