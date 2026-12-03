import type { Conversation } from '../types/chat';

/** Minimal node shape the search needs: id plus its topic. */
export interface SearchableNode {
  id: string;
  topic: string;
}

/** One search result per node, in canvas node order. */
export interface NodeSearchResult {
  nodeId: string;
  /** True when the node topic contains the query. */
  topicMatch: boolean;
  /** Ids of the non-system messages whose content contains the query. */
  messageIds: string[];
}

/** Lower-cases and trims a query; returns '' for blank input. */
export function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase();
}

/**
 * Case-insensitive substring search over node topics and every non-system message.
 * Plain substring matching (no word boundaries) so CJK text is searchable.
 */
export function searchNodes(
  query: string,
  nodes: SearchableNode[],
  conversations: Record<string, Conversation>,
): NodeSearchResult[] {
  const needle = normalizeQuery(query);
  if (!needle) return [];

  const results: NodeSearchResult[] = [];
  for (const node of nodes) {
    const topicMatch = node.topic.toLocaleLowerCase().includes(needle);
    const messageIds = (conversations[node.id]?.messages ?? [])
      .filter((m) => m.role !== 'system' && m.content.toLocaleLowerCase().includes(needle))
      .map((m) => m.id);
    if (topicMatch || messageIds.length > 0) {
      results.push({ nodeId: node.id, topicMatch, messageIds });
    }
  }
  return results;
}

/**
 * Moves through `total` results by `direction`, wrapping at both ends.
 * Returns -1 when there are no results; a -1 current index starts from the first/last result.
 */
export function stepResultIndex(current: number, total: number, direction: 1 | -1): number {
  if (total <= 0) return -1;
  if (current < 0 || current >= total) return direction === 1 ? 0 : total - 1;
  return (current + direction + total) % total;
}

/**
 * Picks the current index after the result list changes: stays on the same node
 * if it still matches, otherwise falls back to the first result (or -1 when empty).
 */
export function reconcileResultIndex(
  previousNodeId: string | null,
  results: NodeSearchResult[],
): number {
  if (results.length === 0) return -1;
  if (previousNodeId === null) return 0;
  const index = results.findIndex((r) => r.nodeId === previousNodeId);
  return index >= 0 ? index : 0;
}

/** Key-event fields needed to detect the search shortcut. */
export interface ShortcutKeyEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** True for Ctrl+F / Cmd+F (no Alt/Shift). */
export function isSearchShortcut(event: ShortcutKeyEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === 'f'
  );
}

/** Minimal element shape used to decide whether the user is typing somewhere. */
export interface EditableTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
}

/** True when focus is in a text field, so browser shortcuts (find, etc.) are left alone. */
export function isEditableTarget(target: EditableTargetLike | null): boolean {
  if (!target) return false;
  const tag = target.tagName?.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true;
}
