import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BookmarkPlus, BookmarkCheck } from 'lucide-react';
import { useBookmarkStore } from '../../stores/bookmarkStore';
import { useFlowStore } from '../../stores/flowStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { bookmarkFromSelection } from '../../utils/bookmarks';

const FEEDBACK_MS = 900;

interface BookmarkSelectionButtonProps {
  nodeId: string;
  messageId: string | null;
  selectedText: string;
  /** Called once the "saved" feedback has been shown. */
  onDone: () => void;
}

export function BookmarkSelectionButton({
  nodeId,
  messageId,
  selectedText,
  onDone,
}: BookmarkSelectionButtonProps) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleClick = (e: React.MouseEvent): void => {
    e.stopPropagation();
    if (saved) return;
    const workspaceId = useWorkspaceStore.getState().activeWorkspaceId;
    if (!workspaceId) return;
    const node = useFlowStore.getState().nodes.find((n) => n.id === nodeId);
    useBookmarkStore.getState().addBookmark(
      bookmarkFromSelection({
        workspaceId,
        nodeId,
        nodeTopic: node?.data.topic ?? '',
        messageId: messageId ?? '',
        selectedText,
      }),
    );
    setSaved(true);
    timerRef.current = setTimeout(onDone, FEEDBACK_MS);
  };

  const Icon = saved ? BookmarkCheck : BookmarkPlus;

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border shadow-lg shadow-black/50 transition-colors ${
        saved
          ? 'border-green-500/60 bg-green-600 text-white'
          : 'border-border bg-surface-800 text-text-primary hover:bg-surface-700'
      }`}
      title={saved ? t('bookmarks.saved') : t('bookmarks.bookmarkSelection')}
    >
      <Icon size={14} />
      <span className="text-xs font-semibold">
        {saved ? t('bookmarks.saved') : t('bookmarks.bookmark')}
      </span>
    </button>
  );
}
