import { describe, it, expect } from 'vitest';
import { applyUserSystemPrompt, combineUserSystemPrompts } from '../userSystemPrompt';
import type { ChatMessage } from '../../types/chat';

function msg(role: ChatMessage['role'], content: string): ChatMessage {
  return { id: `${role}-${content}`, role, content, timestamp: 0 };
}

describe('combineUserSystemPrompts', () => {
  it('returns the global prompt alone', () => {
    expect(combineUserSystemPrompts('Be brief.', '')).toBe('Be brief.');
  });

  it('returns the workspace prompt alone', () => {
    expect(combineUserSystemPrompts('', 'Focus on physics.')).toBe('Focus on physics.');
  });

  it('puts global first, then workspace, separated by a blank line', () => {
    expect(combineUserSystemPrompts('Be brief.', 'Focus on physics.')).toBe(
      'Be brief.\n\nFocus on physics.'
    );
  });

  it('returns an empty string when neither is set', () => {
    expect(combineUserSystemPrompts('', '')).toBe('');
  });

  it('treats missing and whitespace-only prompts as empty', () => {
    expect(combineUserSystemPrompts(undefined, undefined)).toBe('');
    expect(combineUserSystemPrompts('   \n', 'Focus.')).toBe('Focus.');
    expect(combineUserSystemPrompts('  Be brief.  ', undefined)).toBe('Be brief.');
  });
});

describe('applyUserSystemPrompt', () => {
  it('returns messages unchanged when the prompt is empty', () => {
    const messages = [msg('system', 'internal'), msg('user', 'hi')];
    expect(applyUserSystemPrompt(messages, '')).toBe(messages);
  });

  it('appends after the internal system prompt', () => {
    const messages = [msg('system', 'internal'), msg('user', 'hi')];
    const result = applyUserSystemPrompt(messages, 'Be brief.');
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ role: 'system', content: 'internal\n\nBe brief.' });
    expect(result[1]).toBe(messages[1]);
  });

  it('does not mutate the input messages', () => {
    const messages = [msg('system', 'internal'), msg('user', 'hi')];
    applyUserSystemPrompt(messages, 'Be brief.');
    expect(messages[0].content).toBe('internal');
  });

  it('appends to the last of several leading system messages', () => {
    const messages = [msg('system', 'a'), msg('system', 'b'), msg('user', 'hi')];
    const result = applyUserSystemPrompt(messages, 'Be brief.');
    expect(result.map((m) => m.content)).toEqual(['a', 'b\n\nBe brief.', 'hi']);
  });

  it('prepends a system message when there is none', () => {
    const messages = [msg('user', 'hi')];
    const result = applyUserSystemPrompt(messages, 'Be brief.');
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ role: 'system', content: 'Be brief.' });
    expect(result[1]).toBe(messages[0]);
  });
});
