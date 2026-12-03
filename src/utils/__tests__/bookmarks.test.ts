import { describe, it, expect, beforeEach } from 'vitest';
import { bookmarkFromSelection, isBookmarkStale, rehomeBookmarks } from '../bookmarks';
import { useFlowStore } from '../../stores/flowStore';
import type { Bookmark } from '../../types/bookmark';

function bookmark(nodeId: string): Bookmark {
  return {
    id: 'b1',
    workspaceId: 'ws-1',
    nodeId,
    messageId: 'm1',
    text: 'snippet',
    nodeTopic: 'Topic',
    createdAt: 1,
  };
}

beforeEach(() => {
  useFlowStore.setState({ nodes: [], edges: [] });
});

describe('bookmarkFromSelection', () => {
  it('captures the exact selected text along with node, message and workspace', () => {
    const selectedText = 'Rust’s borrow checker — "ownership" rules\n(2 lines)';
    expect(
      bookmarkFromSelection({
        workspaceId: 'ws-1',
        nodeId: 'n1',
        nodeTopic: 'Rust',
        messageId: 'm1',
        selectedText,
      }),
    ).toEqual({
      workspaceId: 'ws-1',
      nodeId: 'n1',
      nodeTopic: 'Rust',
      messageId: 'm1',
      text: selectedText,
    });
  });
});

describe('isBookmarkStale', () => {
  it('is stale when the node no longer exists in flowStore', () => {
    useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'Other' });
    expect(isBookmarkStale(bookmark('deleted-node'), useFlowStore.getState().nodes)).toBe(true);
  });

  it('is not stale when the node exists', () => {
    const nodeId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'Live' });
    expect(isBookmarkStale(bookmark(nodeId), useFlowStore.getState().nodes)).toBe(false);
  });

  it('becomes stale after the node is removed', () => {
    const nodeId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'Live' });
    useFlowStore.getState().removeNode(nodeId);
    expect(isBookmarkStale(bookmark(nodeId), useFlowStore.getState().nodes)).toBe(true);
  });
});

describe('rehomeBookmarks', () => {
  it('moves bookmarks to the new workspace with fresh ids', () => {
    const [result] = rehomeBookmarks([bookmark('n1')], 'ws-new');
    expect(result).toMatchObject({ workspaceId: 'ws-new', nodeId: 'n1', text: 'snippet', createdAt: 1 });
    expect(result.id).not.toBe('b1');
  });

  it('ignores missing or malformed input', () => {
    expect(rehomeBookmarks(undefined, 'ws')).toEqual([]);
    expect(rehomeBookmarks([null, { nodeId: 1 }, 'x'], 'ws')).toEqual([]);
  });
});
