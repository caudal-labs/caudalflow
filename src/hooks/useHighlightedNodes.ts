import { useMemo } from 'react';
import { useNodeHighlightStore } from '../stores/nodeHighlightStore';
import { applyNodeHighlight } from '../utils/nodeHighlight';
import type { ChatNode } from '../types/flow';

/**
 * Decorates nodes with the transient highlight classes for rendering in <ReactFlow>.
 * The returned nodes are render-only; flowStore (and saved workspaces) never see the classes.
 */
export function useHighlightedNodes(nodes: ChatNode[]): ChatNode[] {
  const focusedNodeId = useNodeHighlightStore((s) => s.focusedNodeId);
  const matchNodeIds = useNodeHighlightStore((s) => s.matchNodeIds);
  return useMemo(
    () => applyNodeHighlight(nodes, { focusedNodeId, matchNodeIds }),
    [nodes, focusedNodeId, matchNodeIds],
  );
}
