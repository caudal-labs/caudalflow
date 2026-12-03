import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useFlowStore } from '../../stores/flowStore';
import { useNodeHighlightStore } from '../../stores/nodeHighlightStore';
import { focusAndHighlightNode, focusNode } from '../focusNode';

beforeEach(() => {
  useFlowStore.setState({ nodes: [], edges: [] });
  useNodeHighlightStore.getState().clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('focusNode', () => {
  it('prefers the measured size so collapsed nodes are centered', () => {
    const id = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'T', collapsed: true });
    useFlowStore.setState({
      nodes: useFlowStore.getState().nodes.map((n) =>
        n.id === id ? { ...n, measured: { width: 200, height: 40 } } : n,
      ),
    });
    const setCenter = vi.fn();
    expect(focusNode(id, setCenter)).toBe(true);
    expect(setCenter).toHaveBeenCalledWith(100, 20, { zoom: 0.9, duration: 350 });
  });

  it('falls back to the style size when the node has not been measured', () => {
    const id = useFlowStore.getState().addChatNode({ x: 100, y: 200 }, { topic: 'T' });
    const setCenter = vi.fn();
    expect(focusNode(id, setCenter)).toBe(true);
    // Default style 400x500 → center = (100 + 200, 200 + 250)
    expect(setCenter).toHaveBeenCalledWith(300, 450, { zoom: 0.9, duration: 350 });
  });
});

describe('focusAndHighlightNode', () => {
  it('returns false and highlights nothing for a missing node', () => {
    const setCenter = vi.fn();
    expect(focusAndHighlightNode('missing', setCenter)).toBe(false);
    expect(setCenter).not.toHaveBeenCalled();
    expect(useNodeHighlightStore.getState().focusedNodeId).toBeNull();
  });

  it('pans and flashes the node, then clears the highlight', () => {
    const id = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'T' });
    const setCenter = vi.fn();
    expect(focusAndHighlightNode(id, setCenter, { flashMs: 500 })).toBe(true);
    expect(setCenter).toHaveBeenCalledOnce();
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe(id);
    vi.advanceTimersByTime(500);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBeNull();
  });

  it('keeps a persistent highlight until it is changed', () => {
    const id = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'T' });
    focusAndHighlightNode(id, vi.fn(), { highlight: 'persist' });
    vi.advanceTimersByTime(10_000);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe(id);
  });

  it('does not write highlight state into flowStore nodes', () => {
    const id = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'T' });
    focusAndHighlightNode(id, vi.fn(), { highlight: 'persist' });
    const stored = useFlowStore.getState().nodes[0];
    expect(stored.className).toBeUndefined();
    expect(Object.keys(stored.data)).toEqual(['topic']);
  });
});
