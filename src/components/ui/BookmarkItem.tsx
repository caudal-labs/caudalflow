import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, AlertTriangle } from 'lucide-react';
import type { Bookmark } from '../../types/bookmark';

interface BookmarkItemProps {
  bookmark: Bookmark;
  /** Live topic of the node, or undefined when the node was deleted. */
  liveTopic: string | undefined;
  stale: boolean;
  /** Navigate to the node. Returns false when the node no longer exists. */
  onGoTo: (bookmark: Bookmark) => boolean;
  onRemove: (id: string) => void;
}

export function BookmarkItem({ bookmark, liveTopic, stale, onGoTo, onRemove }: BookmarkItemProps) {
  const { t } = useTranslation();
  const [missing, setMissing] = useState(false);
  const showStale = stale || missing;
  const topic = liveTopic ?? bookmark.nodeTopic;

  const handleGoTo = (): void => {
    if (!onGoTo(bookmark)) setMissing(true);
  };

  return (
    <li className="group rounded-lg border border-border bg-surface-800 hover:border-accent-500/40 transition-colors">
      <button
        onClick={handleGoTo}
        className="w-full text-left px-3 pt-2 pb-1.5"
        title={bookmark.text}
      >
        <p className="text-xs text-text-primary leading-relaxed line-clamp-3 whitespace-pre-wrap break-words">
          {bookmark.text}
        </p>
        {topic && (
          <span className="mt-1 block text-[10px] text-text-muted truncate">{topic}</span>
        )}
      </button>
      <div className="flex items-center justify-between gap-2 px-3 pb-2">
        {showStale ? (
          <span className="flex items-center gap-1 text-[10px] text-amber-400">
            <AlertTriangle size={10} />
            {t('bookmarks.nodeMissing')}
          </span>
        ) : (
          <button
            onClick={handleGoTo}
            className="text-[10px] text-accent-400 hover:text-accent-300 transition-colors"
          >
            {t('bookmarks.goTo')}
          </button>
        )}
        <button
          onClick={() => onRemove(bookmark.id)}
          className={`flex items-center gap-1 text-[10px] transition-colors ${
            showStale
              ? 'text-amber-400 hover:text-red-400'
              : 'text-text-muted hover:text-red-400'
          }`}
          title={t('bookmarks.remove')}
        >
          <Trash2 size={11} />
          {showStale && <span>{t('bookmarks.remove')}</span>}
        </button>
      </div>
    </li>
  );
}
