import { describe, it, expect, beforeEach } from 'vitest';
import { useFlowStore } from '../../stores/flowStore';
import { useChatStore } from '../../stores/chatStore';
import {
  createBranchFromMessage,
  createBranchNode,
  getBranchParentMessages,
  messageBranchLabel,
} from '../branching';

beforeEach(() => {
  useFlowStore.setState({ nodes: [], edges: [] });
  useChatStore.setState({ conversations: {}, activeNodeContext: null });
});

function seedParent(): { parentId: string; ids: string[] } {
  const parentId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'Rust' });
  const chat = useChatStore.getState();
  chat.initConversation(parentId);
  const ids = [
    chat.addMessage(parentId, 'user', 'What is ownership?'),
    chat.addMessage(parentId, 'assistant', 'Ownership is **how Rust manages memory** without a GC.'),
    chat.addMessage(parentId, 'user', 'And borrowing?'),
    chat.addMessage(parentId, 'assistant', 'Borrowing lets you reference data without taking ownership.'),
  ];
  return { parentId, ids };
}

describe('createBranchNode', () => {
  it('creates a linked child node with a branch system prompt', () => {
    const { parentId } = seedParent();

    const childId = createBranchNode(parentId, 'ownership');

    expect(childId).not.toBeNull();
    const child = useFlowStore.getState().nodes.find((n) => n.id === childId)!;
    expect(child.data).toMatchObject({ topic: 'ownership', parentNodeId: parentId, branchText: 'ownership' });
    expect(child.position.x).toBeGreaterThan(0);
    expect(useFlowStore.getState().edges).toEqual([
      expect.objectContaining({ source: parentId, target: childId, data: { label: 'ownership' } }),
    ]);
    const messages = useChatStore.getState().getMessages(childId!);
    expect(messages).toHaveLength(1);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('What is ownership?');
  });

  it('does not anchor selection branches and uses the whole parent conversation', () => {
    const { parentId } = seedParent();

    const childId = createBranchNode(parentId, 'ownership');

    const child = useFlowStore.getState().nodes.find((n) => n.id === childId)!;
    expect('branchFromMessageId' in child.data).toBe(false);
    const systemPrompt = useChatStore.getState().getMessages(childId!)[0].content;
    expect(systemPrompt).toContain('And borrowing?');
  });

  it('returns null when the parent does not exist', () => {
    expect(createBranchNode('missing', 'x')).toBeNull();
    expect(useFlowStore.getState().nodes).toHaveLength(0);
  });
});

describe('createBranchFromMessage', () => {
  it('branches from an assistant message, seeding the exchange that led to it', () => {
    const { parentId, ids } = seedParent();

    const childId = createBranchFromMessage(parentId, ids[1]);

    expect(childId).not.toBeNull();
    const child = useFlowStore.getState().nodes.find((n) => n.id === childId)!;
    expect(child.data.parentNodeId).toBe(parentId);
    expect(child.data.topic).toBe('Ownership is how Rust manages memory wit…');
    expect(child.data.branchText).toBe(child.data.topic);
    expect(useFlowStore.getState().edges[0]).toMatchObject({
      source: parentId,
      target: childId,
      data: { label: child.data.topic },
    });

    const messages = useChatStore.getState().getMessages(childId!);
    expect(messages.map((m) => [m.role, m.content])).toEqual([
      ['system', expect.any(String)],
      ['user', 'What is ownership?'],
      ['assistant', 'Ownership is **how Rust manages memory** without a GC.'],
    ]);
    // Nothing is auto-sent: the branch waits for the user's follow-up
    expect(useChatStore.getState().conversations[childId!].isStreaming).toBe(false);
  });

  it('anchors the branch to the message so later parent questions stay out of its topic hint', () => {
    const { parentId, ids } = seedParent();

    const childId = createBranchFromMessage(parentId, ids[1]);

    const child = useFlowStore.getState().nodes.find((n) => n.id === childId)!;
    expect(child.data.branchFromMessageId).toBe(ids[1]);
    const systemPrompt = useChatStore.getState().getMessages(childId!)[0].content;
    expect(systemPrompt).toContain('What is ownership?');
    expect(systemPrompt).not.toContain('And borrowing?');
  });

  it('keeps the anchor through a save/load (JSON) round trip', () => {
    const { parentId, ids } = seedParent();
    const childId = createBranchFromMessage(parentId, ids[1]);

    const restored = JSON.parse(JSON.stringify(useFlowStore.getState().nodes));
    useFlowStore.getState().setNodes(restored);

    const child = useFlowStore.getState().nodes.find((n) => n.id === childId)!;
    expect(child.data.branchFromMessageId).toBe(ids[1]);
  });

  it('uses the nearest preceding user message as the seeded question', () => {
    const { parentId, ids } = seedParent();

    const childId = createBranchFromMessage(parentId, ids[3]);

    const messages = useChatStore.getState().getMessages(childId!);
    expect(messages.slice(1).map((m) => m.content)).toEqual([
      'And borrowing?',
      'Borrowing lets you reference data without taking ownership.',
    ]);
  });

  it('places successive branches as separate children of the same parent', () => {
    const { parentId, ids } = seedParent();

    const a = createBranchFromMessage(parentId, ids[1]);
    const b = createBranchFromMessage(parentId, ids[3]);

    expect(a).not.toBe(b);
    expect(useFlowStore.getState().getChildCount(parentId)).toBe(2);
  });

  it('refuses user messages, empty messages and unknown ids', () => {
    const { parentId, ids } = seedParent();
    const emptyId = useChatStore.getState().addMessage(parentId, 'assistant', '');

    expect(createBranchFromMessage(parentId, ids[0])).toBeNull();
    expect(createBranchFromMessage(parentId, emptyId)).toBeNull();
    expect(createBranchFromMessage(parentId, 'nope')).toBeNull();
    expect(createBranchFromMessage('missing', ids[1])).toBeNull();
    expect(useFlowStore.getState().nodes).toHaveLength(1);
  });
});

describe('getBranchParentMessages', () => {
  it('cuts the parent conversation after the anchored message', () => {
    const { parentId, ids } = seedParent();

    expect(getBranchParentMessages(parentId, ids[1]).map((m) => m.content)).toEqual([
      'What is ownership?',
      'Ownership is **how Rust manages memory** without a GC.',
    ]);
  });

  it('falls back to all parent messages when the anchor is missing from the parent', () => {
    const { parentId } = seedParent();

    expect(getBranchParentMessages(parentId, 'deleted-message')).toHaveLength(4);
  });

  it('returns all parent messages when there is no anchor (selection branches, old saved nodes)', () => {
    const { parentId } = seedParent();

    expect(getBranchParentMessages(parentId)).toHaveLength(4);
  });
});

describe('messageBranchLabel', () => {
  it('strips markdown and collapses whitespace', () => {
    expect(messageBranchLabel('## Title\n\n**bold** `code`')).toBe('Title bold code');
  });

  it('truncates long content with an ellipsis', () => {
    const label = messageBranchLabel('a'.repeat(100));
    expect(label).toBe(`${'a'.repeat(40)}…`);
  });
});
