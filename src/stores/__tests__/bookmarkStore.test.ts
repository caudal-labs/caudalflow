// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { useBookmarkStore, selectWorkspaceBookmarks, BOOKMARKS_STORAGE_KEY } from '../bookmarkStore';
import type { NewBookmark } from '../../types/bookmark';

function input(overrides: Partial<NewBookmark> = {}): NewBookmark {
  return {
    workspaceId: 'ws-1',
    nodeId: 'node-1',
    messageId: 'msg-1',
    text: 'an important insight',
    nodeTopic: 'Research',
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  useBookmarkStore.setState({ bookmarks: [], panelOpen: false });
});

describe('bookmarkStore', () => {
  describe('addBookmark', () => {
    it('appends a bookmark with the given fields plus id and createdAt', () => {
      const before = Date.now();
      const created = useBookmarkStore.getState().addBookmark(input());
      const { bookmarks } = useBookmarkStore.getState();
      expect(bookmarks).toHaveLength(1);
      expect(bookmarks[0]).toEqual(created);
      expect(created).toMatchObject(input());
      expect(created.id).toEqual(expect.any(String));
      expect(created.createdAt).toBeGreaterThanOrEqual(before);
    });

    it('appends to the end of the list', () => {
      useBookmarkStore.getState().addBookmark(input({ text: 'first' }));
      useBookmarkStore.getState().addBookmark(input({ text: 'second' }));
      expect(useBookmarkStore.getState().bookmarks.map((b) => b.text)).toEqual(['first', 'second']);
    });
  });

  describe('removeBookmark', () => {
    it('removes only the target bookmark', () => {
      const a = useBookmarkStore.getState().addBookmark(input({ text: 'a' }));
      const b = useBookmarkStore.getState().addBookmark(input({ text: 'b' }));
      const c = useBookmarkStore.getState().addBookmark(input({ text: 'c' }));
      useBookmarkStore.getState().removeBookmark(b.id);
      expect(useBookmarkStore.getState().bookmarks.map((x) => x.id)).toEqual([a.id, c.id]);
    });
  });

  describe('clearBookmarks', () => {
    it('empties the list when called without a workspace', () => {
      useBookmarkStore.getState().addBookmark(input());
      useBookmarkStore.getState().addBookmark(input({ workspaceId: 'ws-2' }));
      useBookmarkStore.getState().clearBookmarks();
      expect(useBookmarkStore.getState().bookmarks).toEqual([]);
    });

    it('clears only the given workspace', () => {
      useBookmarkStore.getState().addBookmark(input());
      const other = useBookmarkStore.getState().addBookmark(input({ workspaceId: 'ws-2' }));
      useBookmarkStore.getState().clearBookmarks('ws-1');
      expect(useBookmarkStore.getState().bookmarks).toEqual([other]);
    });
  });

  describe('setWorkspaceBookmarks', () => {
    it('replaces one workspace’s bookmarks and leaves others alone', () => {
      const keep = useBookmarkStore.getState().addBookmark(input({ workspaceId: 'ws-2' }));
      useBookmarkStore.getState().addBookmark(input({ text: 'old' }));
      const replacement = { ...keep, id: 'new', workspaceId: 'whatever', text: 'new' };
      useBookmarkStore.getState().setWorkspaceBookmarks('ws-1', [replacement]);
      const { bookmarks } = useBookmarkStore.getState();
      expect(bookmarks).toHaveLength(2);
      expect(bookmarks).toContainEqual(keep);
      expect(bookmarks).toContainEqual({ ...replacement, workspaceId: 'ws-1' });
    });
  });

  describe('persistence', () => {
    it('persists bookmarks under caudalflow-bookmarks', () => {
      const created = useBookmarkStore.getState().addBookmark(input());
      const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
      expect(BOOKMARKS_STORAGE_KEY).toBe('caudalflow-bookmarks');
      expect(raw).not.toBeNull();
      expect(JSON.parse(raw!).state.bookmarks).toEqual([created]);
    });

    it('does not persist the transient panelOpen flag', () => {
      useBookmarkStore.getState().togglePanel();
      expect(useBookmarkStore.getState().panelOpen).toBe(true);
      const persisted = JSON.parse(localStorage.getItem(BOOKMARKS_STORAGE_KEY)!).state;
      expect(persisted).toEqual({ bookmarks: [] });
    });
  });

  describe('selectWorkspaceBookmarks', () => {
    it('returns only the given workspace’s bookmarks, newest first', () => {
      useBookmarkStore.setState({
        bookmarks: [
          { ...input({ text: 'old' }), id: '1', createdAt: 1 },
          { ...input({ workspaceId: 'ws-2' }), id: '2', createdAt: 2 },
          { ...input({ text: 'new' }), id: '3', createdAt: 3 },
        ],
      });
      const result = selectWorkspaceBookmarks(useBookmarkStore.getState().bookmarks, 'ws-1');
      expect(result.map((b) => b.text)).toEqual(['new', 'old']);
    });

    it('returns nothing when no workspace is active', () => {
      useBookmarkStore.getState().addBookmark(input());
      expect(selectWorkspaceBookmarks(useBookmarkStore.getState().bookmarks, null)).toEqual([]);
    });
  });
});
