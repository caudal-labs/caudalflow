/** Version of this build, injected from package.json at build time. */
export const APP_VERSION: string = __APP_VERSION__;

const LATEST_VERSION_URL = 'https://registry.npmjs.org/caudalflow/latest';
const SESSION_KEY = 'caudalflow:latest-version';
const TIMEOUT_MS = 5000;

let pending: Promise<string | null> | null = null;

function parseVersion(version: string): number[] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  return match ? match.slice(1, 4).map(Number) : null;
}

/** True when `candidate` is a strictly higher major.minor.patch than `current`. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

function readSessionCache(): string | null {
  try {
    return globalThis.sessionStorage?.getItem(SESSION_KEY) ?? null;
  } catch {
    return null;
  }
}

function writeSessionCache(version: string): void {
  try {
    globalThis.sessionStorage?.setItem(SESSION_KEY, version);
  } catch {
    // Storage unavailable: the in-memory cache still prevents repeat requests.
  }
}

async function requestLatestVersion(): Promise<string | null> {
  try {
    const res = await fetch(LATEST_VERSION_URL, {
      credentials: 'omit',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    const version = (data as { version?: unknown } | null)?.version;
    if (typeof version !== 'string' || !parseVersion(version)) return null;
    writeSessionCache(version);
    return version;
  } catch {
    return null;
  }
}

/**
 * Latest published version from the npm registry, or null if it can't be
 * determined (offline, blocked, malformed). Requests at most once per session
 * and never rejects. Sends no user data: a plain anonymous GET.
 */
export function fetchLatestVersion(): Promise<string | null> {
  if (!pending) {
    const cached = readSessionCache();
    pending = cached ? Promise.resolve(cached) : requestLatestVersion();
  }
  return pending;
}

/** Test-only: clear the in-memory cache. */
export function resetLatestVersionCache(): void {
  pending = null;
}
