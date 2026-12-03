import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import pkg from '../../../package.json';
import {
  APP_VERSION,
  isNewerVersion,
  fetchLatestVersion,
  resetLatestVersionCache,
} from '../version';

describe('APP_VERSION', () => {
  it('matches the version in package.json', () => {
    expect(APP_VERSION).toBe(pkg.version);
  });
});

describe('isNewerVersion', () => {
  it('detects higher major, minor and patch', () => {
    expect(isNewerVersion('3.0.0', '2.9.9')).toBe(true);
    expect(isNewerVersion('2.1.0', '2.0.9')).toBe(true);
    expect(isNewerVersion('2.0.1', '2.0.0')).toBe(true);
  });

  it('returns false for equal or older versions', () => {
    expect(isNewerVersion('2.0.0', '2.0.0')).toBe(false);
    expect(isNewerVersion('1.9.9', '2.0.0')).toBe(false);
    expect(isNewerVersion('2.0.0', '2.0.10')).toBe(false);
  });

  it('accepts a leading v and ignores prerelease suffixes', () => {
    expect(isNewerVersion('v2.0.1', '2.0.0')).toBe(true);
    expect(isNewerVersion('2.0.0-beta.1', '2.0.0')).toBe(false);
  });

  it('returns false for malformed input', () => {
    expect(isNewerVersion('latest', '2.0.0')).toBe(false);
    expect(isNewerVersion('2.0.1', '')).toBe(false);
  });
});

describe('fetchLatestVersion', () => {
  const fetchMock = vi.fn();
  const store = new Map<string, string>();

  beforeEach(() => {
    resetLatestVersionCache();
    store.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the version from the registry and requests it only once', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ version: '9.9.9' }) });

    expect(await fetchLatestVersion()).toBe('9.9.9');
    expect(await fetchLatestVersion()).toBe('9.9.9');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://registry.npmjs.org/caudalflow/latest');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: 'omit' });
  });

  it('reuses the session cache across reloads without fetching', async () => {
    store.set('caudalflow:latest-version', '5.0.0');

    expect(await fetchLatestVersion()).toBe('5.0.0');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('resolves null when offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect(await fetchLatestVersion()).toBeNull();
  });

  it('resolves null on a non-OK response or malformed body', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    expect(await fetchLatestVersion()).toBeNull();

    resetLatestVersionCache();
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ version: 42 }) });
    expect(await fetchLatestVersion()).toBeNull();
  });
});
