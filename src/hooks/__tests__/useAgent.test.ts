import { describe, it, expect } from 'vitest';
import { appendText } from '../useAgent';
import type { AgentMessagePart } from '../useAgent';

describe('appendText', () => {
  it('merges streamed text into the last text part', () => {
    expect(appendText([{ type: 'text', text: 'Hel' }], 'lo')).toEqual([{ type: 'text', text: 'Hello' }]);
  });

  it('starts a new text part after a tool call, keeping the order', () => {
    const tool: AgentMessagePart = { type: 'tool', tool: { id: 'c1', name: 'createChatNode', input: {}, ok: true, output: 'ok' } };
    expect(appendText([{ type: 'text', text: 'Plan.' }, tool], 'Done.')).toEqual([
      { type: 'text', text: 'Plan.' },
      tool,
      { type: 'text', text: 'Done.' },
    ]);
  });
});
