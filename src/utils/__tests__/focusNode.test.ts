import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { focusAndHighlightNode, focusNode } from '../focusNode';
import { useFlowStore } from '../../stores/flowStore';
import { useHighlightStore } from '../../stores/highlightStore';

beforeEach(() => {
  vi.useFakeTimers();
  useFlowStore.setState({ nodes: [], edges: [] });
  useHighlightStore.getState().clearHighlight();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('focusNode', () => {
  it('centers the viewport on the node', () => {
    const nodeId = useFlowStore.getState().addChatNode({ x: 100, y: 200 }, { topic: 'T' });
    const setCenter = vi.fn();
    expect(focusNode(nodeId, setCenter)).toBe(true);
    expect(setCenter).toHaveBeenCalledWith(300, 450, { zoom: 0.9, duration: 350 });
  });
});

describe('focusAndHighlightNode', () => {
  it('centers and briefly highlights an existing node', () => {
    const nodeId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'T' });
    const setCenter = vi.fn();
    expect(focusAndHighlightNode(nodeId, setCenter, 1000)).toBe(true);
    expect(setCenter).toHaveBeenCalledTimes(1);
    expect(useHighlightStore.getState().highlightedNodeId).toBe(nodeId);

    vi.advanceTimersByTime(1000);
    expect(useHighlightStore.getState().highlightedNodeId).toBeNull();
  });

  it('returns false and does nothing for a missing node', () => {
    const setCenter = vi.fn();
    expect(focusAndHighlightNode('missing', setCenter)).toBe(false);
    expect(setCenter).not.toHaveBeenCalled();
    expect(useHighlightStore.getState().highlightedNodeId).toBeNull();
  });

  it('restarts the timer when another node is highlighted', () => {
    const a = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'A' });
    const b = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'B' });
    focusAndHighlightNode(a, vi.fn(), 1000);
    vi.advanceTimersByTime(800);
    focusAndHighlightNode(b, vi.fn(), 1000);
    vi.advanceTimersByTime(800);
    expect(useHighlightStore.getState().highlightedNodeId).toBe(b);
    vi.advanceTimersByTime(200);
    expect(useHighlightStore.getState().highlightedNodeId).toBeNull();
  });
});
