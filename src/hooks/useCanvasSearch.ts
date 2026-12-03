import { useCallback, useEffect, useMemo, useState } from 'react';
import { useReactFlow } from '@xyflow/react';
import { useFlowStore } from '../stores/flowStore';
import { useChatStore } from '../stores/chatStore';
import { useNodeHighlightStore } from '../stores/nodeHighlightStore';
import { useDebouncedValue } from './useDebouncedValue';
import { focusAndHighlightNode } from '../utils/focusNode';
import {
  reconcileResultIndex,
  searchNodes,
  stepResultIndex,
  type NodeSearchResult,
  type SearchableNode,
} from '../utils/canvasSearch';

export const SEARCH_DEBOUNCE_MS = 200;

export interface CanvasSearchState {
  query: string;
  setQuery: (query: string) => void;
  /** True while the typed query has not been searched yet. */
  pending: boolean;
  results: NodeSearchResult[];
  /** Index of the current result, -1 when there are none. */
  activeIndex: number;
  next: () => void;
  previous: () => void;
}

/**
 * Search state for the canvas search bar. Drives the transient highlight store while mounted
 * (matches highlighted, others dimmed, current match centered) and clears it on unmount.
 */
export function useCanvasSearch(): CanvasSearchState {
  const { setCenter } = useReactFlow();
  const nodes = useFlowStore((s) => s.nodes);
  const conversations = useChatStore((s) => s.conversations);
  const [query, setQuery] = useState('');
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  // Only re-search when topics change, not on every drag/resize of a node.
  const topicsKey = nodes.map((n) => `${n.id}\u0000${n.data.topic}`).join('\u0001');
  const searchable = useMemo<SearchableNode[]>(
    () => useFlowStore.getState().nodes.map((n) => ({ id: n.id, topic: n.data.topic })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- topicsKey captures the relevant node changes
    [topicsKey],
  );

  const results = useMemo(
    () => searchNodes(debouncedQuery, searchable, conversations),
    [debouncedQuery, searchable, conversations],
  );
  const activeIndex = reconcileResultIndex(currentNodeId, results);
  const activeNodeId = activeIndex >= 0 ? results[activeIndex].nodeId : null;

  const matchKey = results.map((r) => r.nodeId).join(',');
  useEffect(() => {
    useNodeHighlightStore.getState().setMatches(matchKey ? matchKey.split(',') : null);
  }, [matchKey]);

  useEffect(() => {
    if (activeNodeId) {
      focusAndHighlightNode(activeNodeId, setCenter, { highlight: 'persist' });
    } else {
      useNodeHighlightStore.getState().setFocusedNode(null);
    }
  }, [activeNodeId, setCenter]);

  useEffect(() => () => useNodeHighlightStore.getState().clear(), []);

  const step = useCallback(
    (direction: 1 | -1) => {
      const index = stepResultIndex(activeIndex, results.length, direction);
      if (index < 0) return;
      const nodeId = results[index].nodeId;
      setCurrentNodeId(nodeId);
      // Re-center even when cycling back onto the same node (single result).
      if (nodeId === activeNodeId) focusAndHighlightNode(nodeId, setCenter, { highlight: 'persist' });
    },
    [activeIndex, activeNodeId, results, setCenter],
  );

  return {
    query,
    setQuery,
    pending: query !== debouncedQuery,
    results,
    activeIndex,
    next: useCallback(() => step(1), [step]),
    previous: useCallback(() => step(-1), [step]),
  };
}
