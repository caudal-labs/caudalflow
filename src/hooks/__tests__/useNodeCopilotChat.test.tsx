/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act, useEffect } from 'react';
import { useFlowStore } from '../../stores/flowStore';
import { useChatStore } from '../../stores/chatStore';
import { generateTitle, streamChat } from '../../services/llm';
import en from '../../i18n/locales/en.json';
import zh from '../../i18n/locales/zh.json';
import { useNodeCopilotChat } from '../useNodeCopilotChat';
import { createBranchFromMessage, createBranchNode } from '../../utils/branching';
import type { ChatMessage } from '../../types/chat';

vi.mock('../../services/llm', () => ({
  streamChat: vi.fn(
    (_messages: unknown, callbacks: { onToken: (t: string) => void; onDone: () => void }) => {
      callbacks.onToken('An answer');
      callbacks.onDone();
    },
  ),
  generateTitle: vi.fn(
    (_user: string, _assistant: string, onTitle: (title: string) => void) => {
      onTitle('Generated Title');
    },
  ),
}));

type SendMessage = (content: string) => Promise<void>;

// Tell React this environment supports act() (silences warnings under jsdom).
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('useNodeCopilotChat auto-title', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderHookFor = (nodeId: string, topic: string): SendMessage => {
    let send: SendMessage | undefined;
    const capture = (fn: SendMessage): void => {
      send = fn;
    };
    const Harness = ({ onReady }: { onReady: (fn: SendMessage) => void }): null => {
      const { sendMessage } = useNodeCopilotChat(nodeId, topic);
      useEffect(() => {
        onReady(sendMessage);
      }, [onReady, sendMessage]);
      return null;
    };
    act(() => {
      root.render(<Harness onReady={capture} />);
    });
    return send!;
  };

  const sendFirstMessage = async (topic: string): Promise<string> => {
    const nodeId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic });
    useChatStore.getState().initConversation(nodeId);
    const send = renderHookFor(nodeId, topic);
    await act(async () => {
      await send('Hello');
    });
    return useFlowStore.getState().nodes.find((n) => n.id === nodeId)!.data.topic;
  };

  beforeEach(() => {
    useFlowStore.setState({ nodes: [], edges: [] });
    useChatStore.setState({ conversations: {}, activeNodeContext: null });
    vi.mocked(generateTitle).mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('generates a title for a node with the English default topic', async () => {
    expect(await sendFirstMessage(en.canvas.newChat)).toBe('Generated Title');
    expect(generateTitle).toHaveBeenCalledTimes(1);
  });

  it('generates a title for a node with the Chinese default topic (#26)', async () => {
    expect(await sendFirstMessage(zh.canvas.newChat)).toBe('Generated Title');
    expect(generateTitle).toHaveBeenCalledTimes(1);
  });

  it('does not overwrite a topic the user has already named', async () => {
    expect(await sendFirstMessage('My custom topic')).toBe('My custom topic');
    expect(generateTitle).not.toHaveBeenCalled();
  });
});

describe('useNodeCopilotChat branch prompt', () => {
  let container: HTMLDivElement;
  let root: Root;
  let parentId: string;
  let ids: string[];

  beforeEach(() => {
    useFlowStore.setState({ nodes: [], edges: [] });
    useChatStore.setState({ conversations: {}, activeNodeContext: null });
    vi.mocked(streamChat).mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    parentId = useFlowStore.getState().addChatNode({ x: 0, y: 0 }, { topic: 'Rust' });
    const chat = useChatStore.getState();
    chat.initConversation(parentId);
    ids = [
      chat.addMessage(parentId, 'user', 'What is ownership?'),
      chat.addMessage(parentId, 'assistant', 'Ownership manages memory.'),
      chat.addMessage(parentId, 'user', 'And borrowing?'),
      chat.addMessage(parentId, 'assistant', 'Borrowing references data.'),
    ];
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  /** Sends a message from `nodeId` and returns the system prompt passed to streamChat. */
  const sentSystemPrompt = async (nodeId: string): Promise<string> => {
    const { topic, branchText } = useFlowStore.getState().nodes.find((n) => n.id === nodeId)!.data;
    let send: SendMessage | undefined;
    const Harness = (): null => {
      const { sendMessage } = useNodeCopilotChat(nodeId, topic, parentId, branchText);
      useEffect(() => {
        send = sendMessage;
      }, [sendMessage]);
      return null;
    };
    act(() => {
      root.render(<Harness />);
    });
    await act(async () => {
      await send!('Tell me more');
    });
    const messages = vi.mocked(streamChat).mock.calls[0][0] as ChatMessage[];
    return messages[0].content;
  };

  it('only uses parent questions up to the anchored message for a message branch', async () => {
    const childId = createBranchFromMessage(parentId, ids[1])!;

    const prompt = await sentSystemPrompt(childId);

    expect(prompt).toContain('What is ownership?');
    expect(prompt).not.toContain('And borrowing?');
  });

  it('falls back to the whole parent conversation if the anchored message is gone', async () => {
    const childId = createBranchFromMessage(parentId, ids[1])!;
    const remaining = useChatStore.getState().getMessages(parentId).filter((m) => m.id !== ids[1]);
    useChatStore.getState().setConversationMessages(parentId, remaining);

    const prompt = await sentSystemPrompt(childId);

    expect(prompt).toContain('And borrowing?');
  });

  it('keeps using the whole parent conversation for a selection branch', async () => {
    const childId = createBranchNode(parentId, 'ownership')!;

    const prompt = await sentSystemPrompt(childId);

    expect(prompt).toContain('What is ownership?');
    expect(prompt).toContain('And borrowing?');
  });
});
