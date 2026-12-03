import { useFlowStore } from '../stores/flowStore';
import { DEFAULT_FLASH_MS, useNodeHighlightStore } from '../stores/nodeHighlightStore';

export type SetCenterFn = (x: number, y: number, opts: { zoom: number; duration: number }) => void;

export const FOCUS_ZOOM = 0.9;
export const FOCUS_DURATION_MS = 350;

export function numberStyleValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * Pans/zooms the viewport so the node is centered. Pass ReactFlow's `setCenter`
 * (from `useReactFlow()`). Uses the measured size when known, so collapsed nodes
 * are centered correctly. Returns false if the node does not exist.
 */
export function focusNode(nodeId: string, setCenter: SetCenterFn): boolean {
  const node = useFlowStore.getState().nodes.find((item) => item.id === nodeId);
  if (!node) return false;

  const width = numberStyleValue(node.measured?.width ?? node.style?.width, 400);
  const height = numberStyleValue(node.measured?.height ?? node.style?.height, 500);
  setCenter(node.position.x + width / 2, node.position.y + height / 2, {
    zoom: FOCUS_ZOOM,
    duration: FOCUS_DURATION_MS,
  });
  return true;
}

export interface FocusAndHighlightOptions {
  /** 'flash' highlights briefly (default); 'persist' keeps it until the highlight store changes. */
  highlight?: 'flash' | 'persist';
  flashMs?: number;
}

/**
 * Pans to a node and highlights it via the transient nodeHighlightStore.
 * Shared "jump to node" behaviour for canvas search, bookmarks, agent focus, etc.
 */
export function focusAndHighlightNode(
  nodeId: string,
  setCenter: SetCenterFn,
  options: FocusAndHighlightOptions = {},
): boolean {
  if (!focusNode(nodeId, setCenter)) return false;
  const store = useNodeHighlightStore.getState();
  if (options.highlight === 'persist') {
    store.setFocusedNode(nodeId);
  } else {
    store.flashNode(nodeId, options.flashMs ?? DEFAULT_FLASH_MS);
  }
  return true;
}
