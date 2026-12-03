import { useTranslation } from 'react-i18next';
import { APP_VERSION } from '../../utils/version';
import { useUpdateAvailable } from '../../hooks/useUpdateAvailable';

const RELEASES_URL = 'https://github.com/caudal-labs/caudalflow/releases';

export function AppVersion() {
  const { t } = useTranslation();
  const latest = useUpdateAvailable();

  return (
    <p className="text-[10px] text-text-muted text-center mt-1" data-testid="app-version">
      {t('settings.version', { version: APP_VERSION })}
      {latest && (
        <>
          {' · '}
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-400 hover:underline"
          >
            {t('settings.updateAvailable', { version: latest })}
          </a>
        </>
      )}
    </p>
  );
}
