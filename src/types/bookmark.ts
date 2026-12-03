export interface Bookmark {
  id: string;
  /** Workspace the bookmark belongs to; only the active workspace's bookmarks are shown. */
  workspaceId: string;
  nodeId: string;
  messageId: string;
  /** The selected text snippet: a snapshot, not updated if the message changes. */
  text: string;
  /** Cached for display without looking up the node (also shown for stale bookmarks). */
  nodeTopic: string;
  createdAt: number;
}

export type NewBookmark = Omit<Bookmark, 'id' | 'createdAt'>;
