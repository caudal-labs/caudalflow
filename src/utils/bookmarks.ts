import type { Bookmark, NewBookmark } from '../types/bookmark';
import type { ChatNode } from '../types/flow';

export interface SelectionBookmarkInput {
  workspaceId: string;
  nodeId: string;
  nodeTopic: string;
  messageId: string;
  selectedText: string;
}

/** Builds a bookmark payload from a text selection, keeping the selected text verbatim. */
export function bookmarkFromSelection(input: SelectionBookmarkInput): NewBookmark {
  return {
    workspaceId: input.workspaceId,
    nodeId: input.nodeId,
    nodeTopic: input.nodeTopic,
    messageId: input.messageId,
    text: input.selectedText,
  };
}

/** A bookmark is stale when the node it points to no longer exists on the canvas. */
export function isBookmarkStale(bookmark: Bookmark, nodes: ChatNode[]): boolean {
  return !nodes.some((node) => node.id === bookmark.nodeId);
}

/** Copies bookmarks into another workspace with fresh ids (used when importing a workspace file). */
export function rehomeBookmarks(bookmarks: unknown, workspaceId: string): Bookmark[] {
  if (!Array.isArray(bookmarks)) return [];
  return bookmarks
    .filter(
      (b): b is Bookmark =>
        !!b && typeof b === 'object' && typeof b.nodeId === 'string' && typeof b.text === 'string',
    )
    .map((b) => ({
      id: crypto.randomUUID(),
      workspaceId,
      nodeId: b.nodeId,
      messageId: typeof b.messageId === 'string' ? b.messageId : '',
      text: b.text,
      nodeTopic: typeof b.nodeTopic === 'string' ? b.nodeTopic : '',
      createdAt: typeof b.createdAt === 'number' ? b.createdAt : Date.now(),
    }));
}
