import { describe, it, expect } from 'vitest';
import { isDefaultTopic } from '../defaultTopic';
import { resources } from '../../i18n/resources';

describe('isDefaultTopic', () => {
  it.each(Object.entries(resources))(
    'recognises the %s default topic',
    (_lang, { translation }) => {
      expect(isDefaultTopic(translation.canvas.newChat)).toBe(true);
    },
  );

  it('recognises the Chinese default topic (#26)', () => {
    expect(isDefaultTopic('新建对话')).toBe(true);
  });

  it('rejects user-named or missing topics', () => {
    expect(isDefaultTopic('Quantum computing basics')).toBe(false);
    expect(isDefaultTopic('')).toBe(false);
    expect(isDefaultTopic(undefined)).toBe(false);
  });
});
