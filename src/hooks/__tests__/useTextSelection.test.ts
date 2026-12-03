// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { messageIdFromNode } from '../useTextSelection';

describe('messageIdFromNode', () => {
  it('finds the message id from a text node inside a message', () => {
    document.body.innerHTML = '<div data-message-id="msg-42"><p><strong>hello</strong> world</p></div>';
    const textNode = document.querySelector('strong')!.firstChild;
    expect(messageIdFromNode(textNode)).toBe('msg-42');
  });

  it('returns null outside any message', () => {
    document.body.innerHTML = '<div><p>loose</p></div>';
    expect(messageIdFromNode(document.querySelector('p')!.firstChild)).toBeNull();
    expect(messageIdFromNode(null)).toBeNull();
  });
});
