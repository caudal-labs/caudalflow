import { useTranslation } from 'react-i18next';
import { Bookmark } from 'lucide-react';
import { useBookmarkStore } from '../../stores/bookmarkStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { Tooltip } from '../ui/Tooltip';

interface BookmarksToggleButtonProps {
  className: string;
}

export function BookmarksToggleButton({ className }: BookmarksToggleButtonProps) {
  const { t } = useTranslation();
  const panelOpen = useBookmarkStore((s) => s.panelOpen);

  const handleClick = (): void => {
    const opening = !useBookmarkStore.getState().panelOpen;
    // Both panels slide in from the right — don't stack them.
    if (opening) useSettingsStore.getState().setShowSettings(false);
    useBookmarkStore.getState().setPanelOpen(opening);
  };

  return (
    <Tooltip content={t('bookmarks.title')}>
      <button
        onClick={handleClick}
        className={`${className} ${panelOpen ? 'text-accent-400' : ''}`}
      >
        <Bookmark size={18} />
      </button>
    </Tooltip>
  );
}
