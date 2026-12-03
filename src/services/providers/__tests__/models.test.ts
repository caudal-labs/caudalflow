import { describe, it, expect } from 'vitest';
import {
  anthropicSupportsEffort,
  anthropicSupportsFallback,
  getDefaultModel,
  getModelOptions,
  supportsTemperature,
  tokenLimitField,
  utilityParams,
} from '../models';

describe('model catalog', () => {
  it('has a default model that is in each provider list', () => {
    for (const provider of ['anthropic', 'openai', 'gemini', 'deepseek', 'qwen', 'fireworks']) {
      const ids = getModelOptions(provider).map((m) => m.id);
      expect(ids).toContain(getDefaultModel(provider));
    }
  });

  it('has no catalog for mock or custom', () => {
    expect(getDefaultModel('custom')).toBeUndefined();
    expect(getModelOptions('mock')).toEqual([]);
  });
});

describe('supportsTemperature', () => {
  it('is false for Claude models', () => {
    expect(supportsTemperature('anthropic', 'claude-opus-5-5')).toBe(false);
  });

  it('is false for OpenAI reasoning models and true for older ones', () => {
    expect(supportsTemperature('openai', 'gpt-6.2-sol')).toBe(false);
    expect(supportsTemperature('openai', 'gpt-5.6-sol')).toBe(false);
    expect(supportsTemperature('openai', 'o4-mini')).toBe(false);
    expect(supportsTemperature('openai', 'gpt-4o')).toBe(true);
  });

  it('is true for Gemini and custom servers', () => {
    expect(supportsTemperature('gemini', 'gemini-4-hydrogen')).toBe(true);
    expect(supportsTemperature('custom', 'llama3')).toBe(true);
  });
});

describe('Anthropic capabilities', () => {
  it('knows which models take effort', () => {
    expect(anthropicSupportsEffort('claude-opus-5-5')).toBe(true);
    expect(anthropicSupportsEffort('claude-haiku-5-5')).toBe(true);
    expect(anthropicSupportsEffort('claude-sonnet-4-6')).toBe(true);
    expect(anthropicSupportsEffort('claude-haiku-4-5')).toBe(false);
  });

  it('knows which models take the refusal fallback', () => {
    expect(anthropicSupportsFallback('claude-opus-5-5')).toBe(true);
    expect(anthropicSupportsFallback('claude-sonnet-5-5')).toBe(true);
    expect(anthropicSupportsFallback('claude-fable-5-2')).toBe(true);
    expect(anthropicSupportsFallback('claude-haiku-5-5')).toBe(false);
    expect(anthropicSupportsFallback('claude-opus-5-5-20260101')).toBe(false);
  });
});

describe('utilityParams', () => {
  it('keeps reasoning short or off for each provider', () => {
    expect(utilityParams('gemini', 'gemini-4-hydrogen')).toEqual({ reasoning_effort: 'low' });
    expect(utilityParams('openai', 'gpt-6.2-sol')).toEqual({ reasoning_effort: 'low' });
    expect(utilityParams('deepseek', 'deepseek-flash')).toEqual({ reasoning_effort: 'none' });
    expect(utilityParams('qwen', 'qwen3.7-plus')).toEqual({ enable_thinking: false });
    expect(utilityParams('fireworks', 'accounts/fireworks/models/deepseek-v4p1-flash'))
      .toEqual({ reasoning_effort: 'none' });
    expect(utilityParams('fireworks', 'accounts/fireworks/models/kimi-k3p1-pro'))
      .toEqual({ reasoning_effort: 'none' });
  });

  it('sends nothing for non-reasoning or unknown models', () => {
    expect(utilityParams('openai', 'gpt-4o')).toEqual({});
    expect(utilityParams('qwen', 'qwen-max')).toEqual({});
    expect(utilityParams('custom', 'llama3')).toEqual({});
    expect(utilityParams('fireworks', 'accounts/fireworks/models/glm-5p3')).toEqual({});
  });
});

describe('tokenLimitField', () => {
  it('uses max_tokens for DeepSeek and max_completion_tokens elsewhere', () => {
    expect(tokenLimitField('deepseek')).toBe('max_tokens');
    expect(tokenLimitField('qwen')).toBe('max_completion_tokens');
    expect(tokenLimitField('openai')).toBe('max_completion_tokens');
  });
});
