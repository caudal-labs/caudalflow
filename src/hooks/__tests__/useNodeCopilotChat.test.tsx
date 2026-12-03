/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act, useEffect } from 'react';
import { useFlowStore } from '../../stores/flowStore';
import { useChatStore } from '../../stores/chatStore';
import { generateTitle } from '../../services/llm';
import en from '../../i18n/locales/en.json';
import zh from '../../i18n/locales/zh.json';
import { useNodeCopilotChat } from '../useNodeCopilotChat';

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
