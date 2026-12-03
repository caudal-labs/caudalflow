import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useReactFlow } from '@xyflow/react';
import { X, Bookmark as BookmarkIcon } from 'lucide-react';
import { useBookmarkStore, selectWorkspaceBookmarks } from '../../stores/bookmarkStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useFlowStore } from '../../stores/flowStore';
import { focusAndHighlightNode } from '../../utils/focusNode';
import { isBookmarkStale } from '../../utils/bookmarks';
import type { Bookmark } from '../../types/bookmark';
import { BookmarkItem } from './BookmarkItem';

export function BookmarksPanel() {
  const { t } = useTranslation();
  const { setCenter } = useReactFlow();
  const panelOpen = useBookmarkStore((s) => s.panelOpen);
  const setPanelOpen = useBookmarkStore((s) => s.setPanelOpen);
  const allBookmarks = useBookmarkStore((s) => s.bookmarks);
  const removeBookmark = useBookmarkStore((s) => s.removeBookmark);
  const clearBookmarks = useBookmarkStore((s) => s.clearBookmarks);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const nodes = useFlowStore((s) => s.nodes);

  const bookmarks = useMemo(
    () => selectWorkspaceBookmarks(allBookmarks, activeWorkspaceId),
    [allBookmarks, activeWorkspaceId],
  );

  const handleGoTo = useCallback(
    (bookmark: Bookmark): boolean =>
      focusAndHighlightNode(bookmark.nodeId, setCenter, { highlight: 'flash', flashMs: 1600 }),
    [setCenter],
  );

  if (!panelOpen) return null;

  return (
    <div className="absolute top-0 right-0 z-50 h-full w-80 bg-surface-900 border-l border-border shadow-2xl shadow-black/50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h2 className="text-sm font-semibold text-text-primary">{t('bookmarks.title')}</h2>
        <div className="flex items-center gap-3">
          {bookmarks.length > 0 && activeWorkspaceId && (
            <button
              onClick={() => clearBookmarks(activeWorkspaceId)}
              className="text-xs text-text-muted hover:text-red-400 transition-colors"
            >
              {t('bookmarks.clearAll')}
            </button>
          )}
          <button
            onClick={() => setPanelOpen(false)}
            className="text-text-secondary hover:text-text-primary transition-colors"
            title={t('bookmarks.close')}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {bookmarks.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center text-text-muted">
          <BookmarkIcon size={24} />
          <p className="text-xs leading-relaxed">{t('bookmarks.empty')}</p>
        </div>
      ) : (
        <ul className="flex-1 overflow-y-auto p-3 space-y-2">
          {bookmarks.map((bookmark) => {
            const stale = isBookmarkStale(bookmark, nodes);
            const liveTopic = nodes.find((n) => n.id === bookmark.nodeId)?.data.topic;
            return (
              <BookmarkItem
                key={bookmark.id}
                bookmark={bookmark}
                liveTopic={liveTopic}
                stale={stale}
                onGoTo={handleGoTo}
                onRemove={removeBookmark}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}
