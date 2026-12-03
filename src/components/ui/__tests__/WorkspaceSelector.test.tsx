/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { WorkspaceSelector } from '../WorkspaceSelector';

describe('WorkspaceSelector GitHub link', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('points to the canonical caudal-labs/caudalflow repository', () => {
    act(() => {
      root.render(<WorkspaceSelector />);
    });

    const link = container.querySelector<HTMLAnchorElement>('a[href*="github.com"]');
    expect(link).not.toBeNull();
    expect(link?.getAttribute('href')).toBe('https://github.com/caudal-labs/caudalflow');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toContain('noopener');
  });
});
