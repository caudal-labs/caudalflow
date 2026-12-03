import type { ChatNode } from '../types/flow';

export const HIGHLIGHT_CLASS = {
  focused: 'cf-node-focused',
  match: 'cf-node-match',
  dimmed: 'cf-node-dimmed',
} as const;

export interface NodeHighlight {
  focusedNodeId: string | null;
  matchNodeIds: string[] | null;
}

/** CSS class for one node given the transient highlight state ('' when untouched). */
export function getNodeHighlightClass(nodeId: string, highlight: NodeHighlight): string {
  if (nodeId === highlight.focusedNodeId) return HIGHLIGHT_CLASS.focused;
  if (highlight.matchNodeIds === null) return '';
  return highlight.matchNodeIds.includes(nodeId) ? HIGHLIGHT_CLASS.match : HIGHLIGHT_CLASS.dimmed;
}

/**
 * Returns render-only copies of nodes with highlight classes applied.
 * Returns the input array untouched when nothing is highlighted, so the common case is free.
 * The result must only be passed to <ReactFlow>, never written back to flowStore.
 */
export function applyNodeHighlight(nodes: ChatNode[], highlight: NodeHighlight): ChatNode[] {
  if (highlight.focusedNodeId === null && highlight.matchNodeIds === null) return nodes;
  return nodes.map((node) => {
    const cls = getNodeHighlightClass(node.id, highlight);
    if (!cls) return node;
    return { ...node, className: node.className ? `${node.className} ${cls}` : cls };
  });
}
