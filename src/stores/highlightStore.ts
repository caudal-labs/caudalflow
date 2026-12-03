import { create } from 'zustand';

export const DEFAULT_HIGHLIGHT_MS = 1600;

interface HighlightState {
  /** Node briefly highlighted after navigating to it. Transient UI state, never persisted. */
  highlightedNodeId: string | null;
  highlightNode: (nodeId: string, durationMs?: number) => void;
  clearHighlight: () => void;
}

let highlightTimer: ReturnType<typeof setTimeout> | undefined;

export const useHighlightStore = create<HighlightState>()((set) => ({
  highlightedNodeId: null,

  highlightNode: (nodeId: string, durationMs: number = DEFAULT_HIGHLIGHT_MS) => {
    clearTimeout(highlightTimer);
    set({ highlightedNodeId: nodeId });
    highlightTimer = setTimeout(() => {
      set({ highlightedNodeId: null });
    }, durationMs);
  },

  clearHighlight: () => {
    clearTimeout(highlightTimer);
    set({ highlightedNodeId: null });
  },
}));
