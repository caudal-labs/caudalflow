/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';
import i18n from '../../../i18n';
import { ChatMessage } from '../ChatMessage';
import type { ChatMessage as ChatMessageType } from '../../../types/chat';

const userMessage: ChatMessageType = {
  id: 'm1',
  role: 'user',
  content: 'hello **world**',
  timestamp: Date.now(),
};

const assistantMessage: ChatMessageType = {
  id: 'm2',
  role: 'assistant',
  content: 'Here is an answer.',
  timestamp: Date.now(),
};

describe('ChatMessage actions', () => {
  let container: HTMLDivElement;
  let root: Root;
  let clipboardWrite: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    clipboardWrite = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: clipboardWrite },
      configurable: true,
    });
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    container.remove();
  });

  const query = (label: string): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);

  it('copies raw message content and toggles icon state', async () => {
    act(() => {
      root.render(<ChatMessage message={userMessage} exploredTexts={[]} />);
    });

    const button = query('Copy message');
    expect(button).not.toBeNull();

    await act(async () => {
      button?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(clipboardWrite).toHaveBeenCalledWith('hello **world**');
    expect(button?.getAttribute('data-state')).toBe('copied');

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(button?.getAttribute('data-state')).toBe('idle');
  });

  it('renders the action row below the message content', () => {
    act(() => {
      root.render(<ChatMessage message={assistantMessage} exploredTexts={[]} onBranch={vi.fn()} />);
    });

    const actions = container.querySelector('[data-message-actions]');
    const content = container.querySelector('p');
    expect(actions).not.toBeNull();
    expect(content).not.toBeNull();
    // Actions come after the content in document order (i.e. below it)
    expect(content!.compareDocumentPosition(actions!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('calls onBranch with the message id when the branch button is clicked', () => {
    const onBranch = vi.fn();
    act(() => {
      root.render(<ChatMessage message={assistantMessage} exploredTexts={[]} onBranch={onBranch} />);
    });

    const button = query('Branch from this message');
    expect(button).not.toBeNull();
    expect(button?.getAttribute('title')).toBe('Branch from this message');

    act(() => {
      button?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(onBranch).toHaveBeenCalledWith('m2');
  });

  it('does not offer a branch button on user messages', () => {
    act(() => {
      root.render(<ChatMessage message={userMessage} exploredTexts={[]} onBranch={vi.fn()} />);
    });

    expect(query('Copy message')).not.toBeNull();
    expect(query('Branch from this message')).toBeNull();
  });

  it('hides the action row while the message is streaming', () => {
    act(() => {
      root.render(
        <ChatMessage message={assistantMessage} exploredTexts={[]} onBranch={vi.fn()} hideActions />,
      );
    });

    expect(container.querySelector('[data-message-actions]')).toBeNull();
  });

  it('uses translated labels', async () => {
    await act(async () => {
      await i18n.changeLanguage('zh');
    });
    act(() => {
      root.render(<ChatMessage message={assistantMessage} exploredTexts={[]} onBranch={vi.fn()} />);
    });

    expect(query('复制消息')).not.toBeNull();
    expect(query('从此消息新开分支')).not.toBeNull();
  });
});
