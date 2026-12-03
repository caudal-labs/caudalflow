import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useNodeHighlightStore } from '../nodeHighlightStore';

beforeEach(() => {
  useNodeHighlightStore.getState().clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('nodeHighlightStore', () => {
  it('sets and clears matches', () => {
    useNodeHighlightStore.getState().setMatches(['a', 'b']);
    expect(useNodeHighlightStore.getState().matchNodeIds).toEqual(['a', 'b']);
    useNodeHighlightStore.getState().setMatches(null);
    expect(useNodeHighlightStore.getState().matchNodeIds).toBeNull();
  });

  it('flashNode clears the focus after the duration', () => {
    useNodeHighlightStore.getState().flashNode('a', 1000);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe('a');
    vi.advanceTimersByTime(999);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe('a');
    vi.advanceTimersByTime(1);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBeNull();
  });

  it('a later setFocusedNode cancels a pending flash clear', () => {
    useNodeHighlightStore.getState().flashNode('a', 1000);
    useNodeHighlightStore.getState().setFocusedNode('b');
    vi.advanceTimersByTime(2000);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe('b');
  });

  it('a new flash restarts the timer for the new node', () => {
    useNodeHighlightStore.getState().flashNode('a', 1000);
    vi.advanceTimersByTime(800);
    useNodeHighlightStore.getState().flashNode('b', 1000);
    vi.advanceTimersByTime(800);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBe('b');
    vi.advanceTimersByTime(200);
    expect(useNodeHighlightStore.getState().focusedNodeId).toBeNull();
  });

  it('clear resets everything', () => {
    useNodeHighlightStore.getState().setMatches(['a']);
    useNodeHighlightStore.getState().setFocusedNode('a');
    useNodeHighlightStore.getState().clear();
    expect(useNodeHighlightStore.getState()).toMatchObject({ focusedNodeId: null, matchNodeIds: null });
  });
});
