import { describe, it, expect } from 'vitest';
import type { NodeChange } from '@xyflow/react';
import {
  ALIGNMENT_THRESHOLD,
  applyAlignmentToChanges,
  computeAlignment,
  getNodeRect,
  guidesEqual,
  type AlignmentGuide,
  type Rect,
} from '../alignmentGuides';
import { NODE_HEIGHT, NODE_WIDTH } from '../nodeLayout';
import type { ChatNode } from '../../types/flow';

function rect(x: number, y: number, width = 100, height = 50): Rect {
  return { x, y, width, height };
}

function node(id: string, x: number, y: number, extra: Partial<ChatNode> = {}): ChatNode {
  return {
    id,
    type: 'chat',
    position: { x, y },
    data: { topic: id },
    measured: { width: 100, height: 50 },
    ...extra,
  };
}

function find(guides: AlignmentGuide[], orientation: AlignmentGuide['orientation'], position: number): AlignmentGuide | undefined {
  return guides.find((g) => g.orientation === orientation && g.position === position);
}

describe('getNodeRect', () => {
  it('prefers the measured size', () => {
    const n = node('a', 10, 20, { measured: { width: 300, height: 60 }, style: { width: 400, height: 500 } });
    expect(getNodeRect(n)).toEqual({ x: 10, y: 20, width: 300, height: 60 });
  });

  it('falls back to style size, then layout constants', () => {
    const styled = node('a', 0, 0, { measured: undefined, style: { width: 250, height: 120 } });
    expect(getNodeRect(styled)).toMatchObject({ width: 250, height: 120 });

    const bare = node('b', 0, 0, { measured: undefined });
    expect(getNodeRect(bare)).toMatchObject({ width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  it('uses an override position when given', () => {
    expect(getNodeRect(node('a', 0, 0), { x: 7, y: 9 })).toMatchObject({ x: 7, y: 9 });
  });
});

describe('computeAlignment', () => {
  it('returns the original position and no guides when there are no other nodes', () => {
    expect(computeAlignment(rect(13, 27), [])).toEqual({ position: { x: 13, y: 27 }, guides: [] });
  });

  it('returns no guides when nothing is within the threshold', () => {
    const result = computeAlignment(rect(13, 300), [rect(200, 0)]);
    expect(result.position).toEqual({ x: 13, y: 300 });
    expect(result.guides).toEqual([]);
  });

  it('snaps left edges together and draws a vertical guide spanning both nodes', () => {
    const result = computeAlignment(rect(103, 200), [rect(100, 0)]);
    expect(result.position).toEqual({ x: 100, y: 200 });
    expect(find(result.guides, 'vertical', 100)).toEqual({
      orientation: 'vertical',
      position: 100,
      start: 0,
      end: 250,
    });
  });

  it('aligns centers of differently sized nodes', () => {
    // other center x = 150; dragged (width 40) center = x + 20
    const result = computeAlignment(rect(128, 200, 40, 40), [rect(100, 0, 100, 50)]);
    expect(result.position.x).toBe(130);
    expect(find(result.guides, 'vertical', 150)).toBeDefined();
  });

  it('aligns the dragged right edge with another left edge', () => {
    const result = computeAlignment(rect(-96, 200), [rect(0, 0)]);
    expect(result.position.x).toBe(-100);
    expect(find(result.guides, 'vertical', 0)).toBeDefined();
  });

  it('snaps top, center and bottom on the horizontal axis', () => {
    expect(computeAlignment(rect(500, 4), [rect(0, 0)]).position.y).toBe(0); // top
    expect(computeAlignment(rect(500, -2, 100, 20), [rect(0, 0, 100, 20)]).position.y).toBe(0); // all three
    const bottom = computeAlignment(rect(500, 37, 100, 10), [rect(0, 0, 100, 50)]);
    expect(bottom.position.y).toBe(40); // bottoms meet at 50
    expect(find(bottom.guides, 'horizontal', 50)).toEqual({
      orientation: 'horizontal',
      position: 50,
      start: 0,
      end: 600,
    });
  });

  it('snaps each axis independently', () => {
    const result = computeAlignment(rect(102, 503), [rect(100, 0), rect(800, 500)]);
    expect(result.position).toEqual({ x: 100, y: 500 });
    expect(find(result.guides, 'vertical', 100)).toBeDefined();
    expect(find(result.guides, 'horizontal', 500)).toBeDefined();
  });

  it('picks the closest candidate when several are in range', () => {
    const result = computeAlignment(rect(104, 300), [rect(100, 0), rect(105, 600)]);
    expect(result.position.x).toBe(105);
  });

  it('activates exactly at the threshold and not beyond it', () => {
    expect(computeAlignment(rect(100 + ALIGNMENT_THRESHOLD, 300), [rect(100, 0)]).position.x).toBe(100);
    expect(computeAlignment(rect(100 + ALIGNMENT_THRESHOLD + 0.1, 300), [rect(100, 0)]).position.x).toBe(
      100 + ALIGNMENT_THRESHOLD + 0.1
    );
  });

  it('respects a custom threshold', () => {
    expect(computeAlignment(rect(110, 300), [rect(100, 0)], 10).position.x).toBe(100);
    expect(computeAlignment(rect(103, 300), [rect(100, 0)], 2).position.x).toBe(103);
  });

  it('merges guides at the same coordinate and spans all aligned nodes', () => {
    const result = computeAlignment(rect(101, 200), [rect(100, 0), rect(100, 500)]);
    const vertical = result.guides.filter((g) => g.orientation === 'vertical' && g.position === 100);
    expect(vertical).toHaveLength(1);
    expect(vertical[0]).toMatchObject({ start: 0, end: 550 });
  });

  it('shows left, center and right guides when same-width nodes line up', () => {
    const result = computeAlignment(rect(2, 200), [rect(0, 0)]);
    const xs = result.guides.filter((g) => g.orientation === 'vertical').map((g) => g.position);
    expect(xs.sort((a, b) => a - b)).toEqual([0, 50, 100]);
  });
});

describe('guidesEqual', () => {
  const g: AlignmentGuide = { orientation: 'vertical', position: 1, start: 0, end: 10 };

  it('compares guide lists by value', () => {
    expect(guidesEqual([], [])).toBe(true);
    expect(guidesEqual([g], [{ ...g }])).toBe(true);
    expect(guidesEqual([g], [{ ...g, end: 11 }])).toBe(false);
    expect(guidesEqual([g], [])).toBe(false);
  });
});

describe('applyAlignmentToChanges', () => {
  const nodes = [node('a', 100, 0), node('b', 400, 300)];

  function drag(id: string, x: number, y: number, dragging = true): NodeChange<ChatNode> {
    return { id, type: 'position', position: { x, y }, dragging };
  }

  it('snaps a single dragged node and returns guides', () => {
    const result = applyAlignmentToChanges([drag('b', 103, 300)], nodes, { dragActive: true });
    expect(result.changes).toEqual([drag('b', 100, 300)]);
    expect(find(result.guides, 'vertical', 100)).toBeDefined();
  });

  it('snaps the drag-end change but clears the guides', () => {
    const result = applyAlignmentToChanges([drag('b', 103, 300, false)], nodes, { dragActive: true });
    expect(result.changes).toEqual([drag('b', 100, 300, false)]);
    expect(result.guides).toEqual([]);
  });

  it('leaves non-pointer moves (e.g. arrow-key nudges) alone', () => {
    const changes = [drag('b', 103, 300, false)];
    const result = applyAlignmentToChanges(changes, nodes, { dragActive: false });
    expect(result.changes).toBe(changes);
    expect(result.guides).toEqual([]);
  });

  it('passes multi-node drags through untouched', () => {
    const changes = [drag('a', 103, 0), drag('b', 403, 300)];
    const result = applyAlignmentToChanges(changes, nodes, { dragActive: true });
    expect(result.changes).toBe(changes);
    expect(result.guides).toEqual([]);
  });

  it('passes non-drag changes through untouched', () => {
    const changes: NodeChange<ChatNode>[] = [{ id: 'a', type: 'select', selected: true }];
    const result = applyAlignmentToChanges(changes, nodes, { dragActive: false });
    expect(result.changes).toBe(changes);
    expect(result.guides).toEqual([]);
  });

  it('keeps other changes in the batch', () => {
    const select: NodeChange<ChatNode> = { id: 'a', type: 'select', selected: true };
    const result = applyAlignmentToChanges([select, drag('b', 103, 300)], nodes, { dragActive: true });
    expect(result.changes[0]).toBe(select);
    expect(result.changes[1]).toEqual(drag('b', 100, 300));
  });

  it('ignores hidden nodes as alignment targets', () => {
    const withHidden = [node('a', 100, 0, { hidden: true }), node('b', 400, 300)];
    const result = applyAlignmentToChanges([drag('b', 103, 300)], withHidden, { dragActive: true });
    expect(result.changes).toEqual([drag('b', 103, 300)]);
    expect(result.guides).toEqual([]);
  });

  it('uses measured sizes so collapsed nodes align by their real box', () => {
    const collapsed = node('a', 0, 0, { measured: { width: 300, height: 40 }, style: { width: 400, height: 500 } });
    const dragged = node('b', 0, 300);
    // bottom of collapsed node is 40; dragged bottom = y + 50 → aligned at y = -10 (with the 500px style height nothing would align)
    const result = applyAlignmentToChanges([drag('b', 500, -13)], [collapsed, dragged], { dragActive: true });
    expect(result.changes).toEqual([drag('b', 500, -10)]);
  });
});
