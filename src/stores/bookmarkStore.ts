import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Bookmark, NewBookmark } from '../types/bookmark';

interface BookmarkState {
  bookmarks: Bookmark[];
  /** Transient UI state: whether the bookmarks panel is open (not persisted). */
  panelOpen: boolean;
  addBookmark: (bookmark: NewBookmark) => Bookmark;
  removeBookmark: (id: string) => void;
  /** Clears one workspace's bookmarks, or every bookmark when no workspace is given. */
  clearBookmarks: (workspaceId?: string) => void;
  /** Replaces a workspace's bookmarks, e.g. when importing a workspace file. */
  setWorkspaceBookmarks: (workspaceId: string, bookmarks: Bookmark[]) => void;
  togglePanel: () => void;
  setPanelOpen: (open: boolean) => void;
}

export const BOOKMARKS_STORAGE_KEY = 'caudalflow-bookmarks';

export const useBookmarkStore = create<BookmarkState>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      panelOpen: false,

      addBookmark: (input: NewBookmark): Bookmark => {
        const bookmark: Bookmark = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
        };
        set({ bookmarks: [...get().bookmarks, bookmark] });
        return bookmark;
      },

      removeBookmark: (id: string) => {
        set({ bookmarks: get().bookmarks.filter((b) => b.id !== id) });
      },

      clearBookmarks: (workspaceId?: string) => {
        set({
          bookmarks: workspaceId
            ? get().bookmarks.filter((b) => b.workspaceId !== workspaceId)
            : [],
        });
      },

      setWorkspaceBookmarks: (workspaceId: string, bookmarks: Bookmark[]) => {
        const others = get().bookmarks.filter((b) => b.workspaceId !== workspaceId);
        set({
          bookmarks: [...others, ...bookmarks.map((b) => ({ ...b, workspaceId }))],
        });
      },

      togglePanel: () => set({ panelOpen: !get().panelOpen }),
      setPanelOpen: (open: boolean) => set({ panelOpen: open }),
    }),
    {
      name: BOOKMARKS_STORAGE_KEY,
      partialize: (state) => ({ bookmarks: state.bookmarks }),
    }
  )
);

/** Bookmarks belonging to one workspace, newest first. */
export function selectWorkspaceBookmarks(bookmarks: Bookmark[], workspaceId: string | null): Bookmark[] {
  if (!workspaceId) return [];
  return bookmarks
    .filter((b) => b.workspaceId === workspaceId)
    .sort((a, b) => b.createdAt - a.createdAt);
}
