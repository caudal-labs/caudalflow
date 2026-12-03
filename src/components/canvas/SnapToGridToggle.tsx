import { useTranslation } from 'react-i18next';
import { Grid3x3 } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';
import { Tooltip } from '../ui/Tooltip';

interface SnapToGridToggleProps {
  className: string;
}

/** Canvas control button that turns snap-to-grid on and off. */
export function SnapToGridToggle({ className }: SnapToGridToggleProps) {
  const { t } = useTranslation();
  const snapToGrid = useSettingsStore((s) => s.snapToGrid);
  const toggleSnapToGrid = useSettingsStore((s) => s.toggleSnapToGrid);

  return (
    <Tooltip content={t(snapToGrid ? 'canvas.snapToGridOn' : 'canvas.snapToGridOff')}>
      <button
        onClick={toggleSnapToGrid}
        className={`${className} ${snapToGrid ? 'text-accent-400' : ''}`}
        aria-pressed={snapToGrid}
        aria-label={t('canvas.snapToGrid')}
      >
        <Grid3x3 size={18} />
      </button>
    </Tooltip>
  );
}
