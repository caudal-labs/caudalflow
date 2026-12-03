import { useCallback, useRef, useState } from 'react';
import type { OnNodesChange } from '@xyflow/react';
import { useFlowStore } from '../stores/flowStore';
import type { ChatNode } from '../types/flow';
import {
  applyAlignmentToChanges,
  guidesEqual,
  type AlignmentGuide,
} from '../utils/alignmentGuides';

interface AlignmentGuidesHandle {
  /** Drop-in replacement for the flow's onNodesChange that snaps single-node drags to guides. */
  handleNodesChange: OnNodesChange<ChatNode>;
  /** Guides to draw for the current drag; empty when not dragging. */
  guides: AlignmentGuide[];
}

/**
 * Wraps a node-change handler with alignment snapping. Guide state only updates when the
 * guide set actually changes, so a drag that stays aligned doesn't trigger extra renders.
 */
export function useAlignmentGuides(onNodesChange: OnNodesChange<ChatNode>): AlignmentGuidesHandle {
  const [guides, setGuides] = useState<AlignmentGuide[]>([]);
  const dragActiveRef = useRef(false);

  const handleNodesChange = useCallback<OnNodesChange<ChatNode>>(
    (changes) => {
      const positionChanges = changes.filter((c) => c.type === 'position' && c.dragging !== undefined);
      if (positionChanges.length === 0) {
        onNodesChange(changes);
        return;
      }

      const result = applyAlignmentToChanges(changes, useFlowStore.getState().nodes, {
        dragActive: dragActiveRef.current,
      });
      dragActiveRef.current = positionChanges.some((c) => c.type === 'position' && c.dragging === true);
      setGuides((prev) => (guidesEqual(prev, result.guides) ? prev : result.guides));
      onNodesChange(result.changes);
    },
    [onNodesChange]
  );

  return { handleNodesChange, guides };
}
