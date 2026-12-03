import { describe, it, expect } from 'vitest';
import { applyNodeHighlight, getNodeHighlightClass, HIGHLIGHT_CLASS } from '../nodeHighlight';
import type { ChatNode } from '../../types/flow';

function node(id: string, className?: string): ChatNode {
  return { id, type: 'chat', position: { x: 0, y: 0 }, data: { topic: id }, className };
}

describe('getNodeHighlightClass', () => {
  it('returns no class when nothing is highlighted', () => {
    expect(getNodeHighlightClass('a', { focusedNodeId: null, matchNodeIds: null })).toBe('');
  });

  it('marks the focused node even without a match set', () => {
    expect(getNodeHighlightClass('a', { focusedNodeId: 'a', matchNodeIds: null })).toBe(
      HIGHLIGHT_CLASS.focused,
    );
    expect(getNodeHighlightClass('b', { focusedNodeId: 'a', matchNodeIds: null })).toBe('');
  });

  it('highlights matches and dims the rest', () => {
    const state = { focusedNodeId: 'a', matchNodeIds: ['a', 'b'] };
    expect(getNodeHighlightClass('a', state)).toBe(HIGHLIGHT_CLASS.focused);
    expect(getNodeHighlightClass('b', state)).toBe(HIGHLIGHT_CLASS.match);
    expect(getNodeHighlightClass('c', state)).toBe(HIGHLIGHT_CLASS.dimmed);
  });
});

describe('applyNodeHighlight', () => {
  it('returns the same array when nothing is highlighted', () => {
    const nodes = [node('a'), node('b')];
    expect(applyNodeHighlight(nodes, { focusedNodeId: null, matchNodeIds: null })).toBe(nodes);
  });

  it('adds classes to copies without mutating the originals', () => {
    const nodes = [node('a', 'custom'), node('b'), node('c')];
    const result = applyNodeHighlight(nodes, { focusedNodeId: 'a', matchNodeIds: ['a', 'b'] });
    expect(result.map((n) => n.className)).toEqual([
      `custom ${HIGHLIGHT_CLASS.focused}`,
      HIGHLIGHT_CLASS.match,
      HIGHLIGHT_CLASS.dimmed,
    ]);
    expect(nodes[0].className).toBe('custom');
    expect(nodes[1].className).toBeUndefined();
  });

  it('leaves untouched nodes as the same object', () => {
    const nodes = [node('a'), node('b')];
    const result = applyNodeHighlight(nodes, { focusedNodeId: 'a', matchNodeIds: null });
    expect(result[1]).toBe(nodes[1]);
  });
});
