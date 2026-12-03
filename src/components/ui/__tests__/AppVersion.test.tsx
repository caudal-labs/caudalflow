/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import i18n from '../../../i18n';
import { AppVersion } from '../AppVersion';
import { APP_VERSION, resetLatestVersionCache } from '../../../utils/version';

describe('AppVersion', () => {
  let container: HTMLDivElement;
  let root: Root;
  const fetchMock = vi.fn();

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    resetLatestVersionCache();
    sessionStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  });

  async function render(): Promise<HTMLElement> {
    await act(async () => {
      root.render(<AppVersion />);
    });
    return container.querySelector<HTMLElement>('[data-testid="app-version"]')!;
  }

  it('shows the current build version', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ version: APP_VERSION }) });

    const el = await render();

    expect(el.textContent).toBe(`Version v${APP_VERSION}`);
    expect(el.querySelector('a')).toBeNull();
  });

  it('shows an update link when a newer version is published', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ version: '999.0.0' }) });

    const el = await render();

    const link = el.querySelector('a');
    expect(link?.textContent).toBe('v999.0.0 available');
    expect(link?.getAttribute('href')).toBe('https://github.com/caudal-labs/caudalflow/releases');
  });

  it('shows only the version when the check fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    const el = await render();

    expect(el.textContent).toBe(`Version v${APP_VERSION}`);
  });
});
