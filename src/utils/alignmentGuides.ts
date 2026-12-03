import type { NodeChange, NodePositionChange } from '@xyflow/react';
import type { ChatNode } from '../types/flow';
import { NODE_HEIGHT, NODE_WIDTH } from './nodeLayout';

/** Distance (flow px) within which an edge or center counts as aligned and snaps. */
export const ALIGNMENT_THRESHOLD = 5;

/** Grid step used for snap-to-grid; matches the Background dot gap. */
export const SNAP_GRID: [number, number] = [20, 20];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AlignmentGuide {
  /** 'vertical' lines have a fixed x; 'horizontal' lines have a fixed y. */
  orientation: 'vertical' | 'horizontal';
  /** x for vertical guides, y for horizontal guides. */
  position: number;
  /** Where the line starts and ends along the other axis. */
  start: number;
  end: number;
}

export interface AlignmentResult {
  position: { x: number; y: number };
  guides: AlignmentGuide[];
}

/** Two anchors closer than this after snapping are drawn as one guide. */
const EPSILON = 0.5;

/** Returns a node's box, preferring ReactFlow's measured size over style and layout defaults. */
export function getNodeRect(node: ChatNode, position = node.position): Rect {
  const width = node.measured?.width ?? node.width ?? toNumber(node.style?.width) ?? NODE_WIDTH;
  const height = node.measured?.height ?? node.height ?? toNumber(node.style?.height) ?? NODE_HEIGHT;
  return { x: position.x, y: position.y, width, height };
}

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function xAnchors(r: Rect): number[] {
  return [r.x, r.x + r.width / 2, r.x + r.width];
}

function yAnchors(r: Rect): number[] {
  return [r.y, r.y + r.height / 2, r.y + r.height];
}

/** Smallest offset that moves one of the dragged anchors onto one of the others' anchors. */
function findSnapOffset(dragged: number[], others: number[][], threshold: number): number {
  let best = 0;
  let bestDistance = Infinity;
  for (const anchors of others) {
    for (const target of anchors) {
      for (const source of dragged) {
        const offset = target - source;
        const distance = Math.abs(offset);
        if (distance <= threshold && distance < bestDistance) {
          best = offset;
          bestDistance = distance;
        }
      }
    }
  }
  return best;
}

/** Guides for every anchor of `dragged` that coincides with an anchor of another rect. */
function collectGuides(
  dragged: Rect,
  others: Rect[],
  orientation: AlignmentGuide['orientation']
): AlignmentGuide[] {
  const vertical = orientation === 'vertical';
  const anchorsOf = vertical ? xAnchors : yAnchors;
  const spanStart = (r: Rect): number => (vertical ? r.y : r.x);
  const spanEnd = (r: Rect): number => (vertical ? r.y + r.height : r.x + r.width);

  const guides: AlignmentGuide[] = [];
  for (const source of anchorsOf(dragged)) {
    let start = Infinity;
    let end = -Infinity;
    for (const other of others) {
      if (anchorsOf(other).some((target) => Math.abs(target - source) < EPSILON)) {
        start = Math.min(start, spanStart(other));
        end = Math.max(end, spanEnd(other));
      }
    }
    if (start === Infinity) continue;
    if (guides.some((g) => Math.abs(g.position - source) < EPSILON)) continue;
    guides.push({
      orientation,
      position: source,
      start: Math.min(start, spanStart(dragged)),
      end: Math.max(end, spanEnd(dragged)),
    });
  }
  return guides;
}

/**
 * Snaps a dragged rect toward the nearest left/center/right and top/center/bottom
 * alignment with other rects (within `threshold`) and returns the guide lines to draw.
 * Each axis snaps independently.
 */
export function computeAlignment(
  dragged: Rect,
  others: Rect[],
  threshold: number = ALIGNMENT_THRESHOLD
): AlignmentResult {
  if (others.length === 0) {
    return { position: { x: dragged.x, y: dragged.y }, guides: [] };
  }

  const dx = findSnapOffset(xAnchors(dragged), others.map(xAnchors), threshold);
  const dy = findSnapOffset(yAnchors(dragged), others.map(yAnchors), threshold);
  const snapped: Rect = { ...dragged, x: dragged.x + dx, y: dragged.y + dy };

  return {
    position: { x: snapped.x, y: snapped.y },
    guides: [
      ...collectGuides(snapped, others, 'vertical'),
      ...collectGuides(snapped, others, 'horizontal'),
    ],
  };
}

/** True when two guide lists would render identically (used to skip redundant state updates). */
export function guidesEqual(a: AlignmentGuide[], b: AlignmentGuide[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (g, i) =>
      g.orientation === b[i].orientation &&
      g.position === b[i].position &&
      g.start === b[i].start &&
      g.end === b[i].end
  );
}

export interface AlignedChanges {
  changes: NodeChange<ChatNode>[];
  /** Guides to show, or an empty list when nothing is being dragged or aligned. */
  guides: AlignmentGuide[];
}

/**
 * Applies alignment snapping to a batch of ReactFlow node changes.
 * Only single-node drags are aligned; multi-node drags and non-drag changes pass through
 * untouched with no guides. The drag-end change (dragging: false) is still snapped so the
 * node does not jump on release, but returns no guides. Pass `dragActive: false` for
 * batches outside a pointer drag (e.g. arrow-key nudges, which also report dragging: false)
 * so they are never snapped back.
 */
export function applyAlignmentToChanges(
  changes: NodeChange<ChatNode>[],
  nodes: ChatNode[],
  { dragActive, threshold = ALIGNMENT_THRESHOLD }: { dragActive: boolean; threshold?: number }
): AlignedChanges {
  const dragChanges = changes.filter(
    (c): c is NodePositionChange =>
      c.type === 'position' && c.dragging !== undefined && c.position !== undefined
  );
  if (dragChanges.length !== 1) return { changes, guides: [] };

  const change = dragChanges[0];
  if (!change.dragging && !dragActive) return { changes, guides: [] };
  const node = nodes.find((n) => n.id === change.id);
  if (!node || node.parentId || !change.position) return { changes, guides: [] };

  const others = nodes
    .filter((n) => n.id !== node.id && !n.hidden && !n.parentId)
    .map((n) => getNodeRect(n));
  const result = computeAlignment(getNodeRect(node, change.position), others, threshold);

  const snappedChange: NodePositionChange = { ...change, position: result.position };
  return {
    changes: changes.map((c) => (c === change ? snappedChange : c)),
    guides: change.dragging ? result.guides : [],
  };
}
