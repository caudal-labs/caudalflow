import { useEffect, useState } from 'react';
import { APP_VERSION, fetchLatestVersion, isNewerVersion } from '../utils/version';

/** Returns the newer published version if one exists, otherwise null. */
export function useUpdateAvailable(): string | null {
  const [latest, setLatest] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchLatestVersion().then((version) => {
      if (!cancelled && version && isNewerVersion(version, APP_VERSION)) {
        setLatest(version);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return latest;
}
