import { create } from 'zustand';

/**
 * Transient canvas highlight state (search results, "jump to node" flashes).
 * Never persisted: it lives outside flowStore so it cannot leak into saved workspace data.
 */
interface NodeHighlightState {
  /** The node currently emphasised (e.g. the current search match). */
  focusedNodeId: string | null;
  /** When non-null, these nodes are highlighted and every other node is dimmed. */
  matchNodeIds: string[] | null;
  setFocusedNode: (nodeId: string | null) => void;
  setMatches: (nodeIds: string[] | null) => void;
  /** Emphasises a node for `durationMs`, then clears it (unless something else took focus). */
  flashNode: (nodeId: string, durationMs?: number) => void;
  clear: () => void;
}

export const DEFAULT_FLASH_MS = 1600;

let flashTimer: ReturnType<typeof setTimeout> | null = null;

function cancelFlash(): void {
  if (flashTimer !== null) {
    clearTimeout(flashTimer);
    flashTimer = null;
  }
}

export const useNodeHighlightStore = create<NodeHighlightState>((set, get) => ({
  focusedNodeId: null,
  matchNodeIds: null,

  setFocusedNode: (nodeId) => {
    cancelFlash();
    set({ focusedNodeId: nodeId });
  },

  setMatches: (nodeIds) => set({ matchNodeIds: nodeIds }),

  flashNode: (nodeId, durationMs = DEFAULT_FLASH_MS) => {
    cancelFlash();
    set({ focusedNodeId: nodeId });
    flashTimer = setTimeout(() => {
      flashTimer = null;
      if (get().focusedNodeId === nodeId) set({ focusedNodeId: null });
    }, durationMs);
  },

  clear: () => {
    cancelFlash();
    set({ focusedNodeId: null, matchNodeIds: null });
  },
}));
