import { useFlowStore } from '../stores/flowStore';
import { useHighlightStore, DEFAULT_HIGHLIGHT_MS } from '../stores/highlightStore';

export type SetCenterFn = (x: number, y: number, opts: { zoom: number; duration: number }) => void;

export function numberStyleValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Pans and zooms the viewport to center a node. Returns false if the node does not exist. */
export function focusNode(nodeId: string, setCenter: SetCenterFn): boolean {
  const node = useFlowStore.getState().nodes.find((item) => item.id === nodeId);
  if (!node) return false;

  const width = numberStyleValue(node.style?.width, 400);
  const height = numberStyleValue(node.style?.height, 500);
  setCenter(node.position.x + width / 2, node.position.y + height / 2, {
    zoom: 0.9,
    duration: 350,
  });
  return true;
}

/** Centers a node and briefly highlights it so the user spots it. Returns false if missing. */
export function focusAndHighlightNode(
  nodeId: string,
  setCenter: SetCenterFn,
  durationMs: number = DEFAULT_HIGHLIGHT_MS,
): boolean {
  if (!focusNode(nodeId, setCenter)) return false;
  useHighlightStore.getState().highlightNode(nodeId, durationMs);
  return true;
}
