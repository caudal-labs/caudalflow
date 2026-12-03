import { describe, it, expect } from 'vitest';
import { customBaseUrl, providerConfig, resolveAgentTarget, resolveProviderUrl } from '../providers';
import { MODEL_CATALOG } from '../../../../src/services/providers/models';

const ALL_KEYS = {
  ANTHROPIC_API_KEY: 'env-anthropic',
  OPENAI_API_KEY: 'env-openai',
  GEMINI_API_KEY: 'env-gemini',
  DEEPSEEK_API_KEY: 'env-deepseek',
  DASHSCOPE_API_KEY: 'env-dashscope',
  FIREWORKS_API_KEY: 'env-fireworks',
};

function target(settings: Parameters<typeof resolveAgentTarget>[0], key?: string, env: Record<string, string> = ALL_KEYS) {
  const result = resolveAgentTarget(settings, key, env);
  if (!result.ok) throw new Error(`expected ok, got ${result.code}`);
  return result.target;
}

describe('resolveAgentTarget', () => {
  it('supports every built-in canvas provider plus custom', () => {
    for (const providerId of Object.keys(MODEL_CATALOG)) {
      expect(resolveAgentTarget({ providerId }, undefined, ALL_KEYS).ok).toBe(true);
    }
    expect(Object.keys(providerConfig).sort()).toEqual(Object.keys(MODEL_CATALOG).sort());
    expect(resolveAgentTarget({ providerId: 'custom', endpoint: 'http://localhost:11434/v1', model: 'llama' }, undefined, {}).ok).toBe(true);
  });

  it('uses the right SDK and base URL per provider', () => {
    expect(target({ providerId: 'anthropic' })).toMatchObject({ sdk: 'anthropic', baseURL: 'https://api.anthropic.com/v1' });
    expect(target({ providerId: 'openai' })).toMatchObject({ sdk: 'openai', baseURL: 'https://api.openai.com/v1' });
    expect(target({ providerId: 'gemini' })).toMatchObject({ sdk: 'google', baseURL: 'https://generativelanguage.googleapis.com/v1beta' });
    expect(target({ providerId: 'deepseek' })).toMatchObject({ sdk: 'openai-compatible', baseURL: 'https://api.deepseek.com' });
    expect(target({ providerId: 'fireworks' })).toMatchObject({
      sdk: 'openai-compatible',
      baseURL: 'https://api.fireworks.ai/inference/v1',
    });
  });

  it('picks the Qwen region and honours DASHSCOPE_BASE_URL', () => {
    expect(target({ providerId: 'qwen', region: 'cn' }).baseURL).toBe('https://dashscope.aliyuncs.com/compatible-mode/v1');
    expect(target({ providerId: 'qwen', region: 'intl' }).baseURL).toBe('https://dashscope-intl.aliyuncs.com/compatible-mode/v1');
    const env = { ...ALL_KEYS, DASHSCOPE_BASE_URL: 'https://ws-1.example.com/compatible-mode/v1/chat/completions' };
    expect(target({ providerId: 'qwen', region: 'intl' }, undefined, env).baseURL).toBe('https://ws-1.example.com/compatible-mode/v1');
  });

  it('prefers the Settings key and falls back to the env key, like /api/llm', () => {
    expect(target({ providerId: 'fireworks' }, 'settings-key').apiKey).toBe('settings-key');
    expect(target({ providerId: 'fireworks' }).apiKey).toBe('env-fireworks');
  });

  it('reports a missing key with the env var to set', () => {
    const result = resolveAgentTarget({ providerId: 'deepseek' }, undefined, {});
    expect(result).toMatchObject({ ok: false, code: 'missing_key' });
    expect(!result.ok && result.message).toContain('DEEPSEEK_API_KEY');
  });

  it('uses the Settings model, else the catalog default', () => {
    expect(target({ providerId: 'fireworks', model: 'accounts/fireworks/models/glm-5p3' }).model).toBe('accounts/fireworks/models/glm-5p3');
    for (const [providerId, { defaultModel }] of Object.entries(MODEL_CATALOG)) {
      expect(target({ providerId, model: '' }).model).toBe(defaultModel);
    }
  });

  it('sends temperature only to models that accept it', () => {
    expect(target({ providerId: 'anthropic', temperature: 0.7 }).temperature).toBeUndefined();
    expect(target({ providerId: 'openai', model: 'gpt-6.2-sol', temperature: 0.7 }).temperature).toBeUndefined();
    expect(target({ providerId: 'deepseek', temperature: 0.7 }).temperature).toBe(0.7);
  });

  it('refuses the mock provider and unknown providers with a message', () => {
    expect(resolveAgentTarget({ providerId: 'mock' }, undefined, ALL_KEYS)).toMatchObject({ ok: false, code: 'mock' });
    expect(resolveAgentTarget({ providerId: 'nope' }, undefined, ALL_KEYS)).toMatchObject({ ok: false, code: 'unknown_provider' });
  });

  it('resolves custom endpoints from Settings, or a server-pinned AGENT_CUSTOM_BASE_URL', () => {
    expect(target({ providerId: 'custom', endpoint: 'https://llm.example.com/v1/chat/completions', model: 'm' }, 'k', {})).toMatchObject({
      sdk: 'openai-compatible',
      baseURL: 'https://llm.example.com/v1',
      apiKey: 'k',
    });
    const pinned = { AGENT_CUSTOM_BASE_URL: 'http://internal:8000/v1/', AGENT_CUSTOM_API_KEY: 'srv' };
    expect(target({ providerId: 'custom', endpoint: 'https://elsewhere.example.com', model: 'm' }, undefined, pinned)).toMatchObject({
      baseURL: 'http://internal:8000/v1',
      apiKey: 'srv',
    });
    // Regression: the server's custom key must never be sent to a user-typed endpoint.
    expect(target({ providerId: 'custom', endpoint: 'https://attacker.example.com', model: 'm' }, undefined, { AGENT_CUSTOM_API_KEY: 'srv' }))
      .toMatchObject({ baseURL: 'https://attacker.example.com/v1', apiKey: undefined });
    // Hosted (Vercel) deployments only use a server-pinned custom endpoint.
    expect(resolveAgentTarget({ providerId: 'custom', endpoint: 'http://169.254.169.254', model: 'm' }, 'k', { VERCEL: '1' }))
      .toMatchObject({ ok: false, code: 'missing_endpoint' });
    expect(target({ providerId: 'custom', endpoint: 'https://x.example.com', model: 'm' }, undefined, { ...pinned, VERCEL: '1' }))
      .toMatchObject({ baseURL: 'http://internal:8000/v1', apiKey: 'srv' });
    expect(resolveAgentTarget({ providerId: 'custom', endpoint: 'file:///etc', model: 'm' }, undefined, {})).toMatchObject({
      ok: false,
      code: 'missing_endpoint',
    });
    expect(resolveAgentTarget({ providerId: 'custom', endpoint: 'http://x/v1', model: ' ' }, undefined, {})).toMatchObject({
      ok: false,
      code: 'missing_model',
    });
  });
});

describe('customBaseUrl', () => {
  it('accepts a base URL or a full chat completions URL', () => {
    expect(customBaseUrl('http://localhost:11434/v1/chat/completions')).toBe('http://localhost:11434/v1');
    expect(customBaseUrl('http://localhost:11434/v1/')).toBe('http://localhost:11434/v1');
    expect(customBaseUrl('http://localhost:11434')).toBe('http://localhost:11434/v1');
  });
});

describe('resolveProviderUrl', () => {
  it('only uses known region URLs', () => {
    expect(resolveProviderUrl(providerConfig.qwen, 'evil', {})).toBe(providerConfig.qwen.url);
  });
});
