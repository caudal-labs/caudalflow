/**
 * The one provider table the BFF uses: the `/api/llm` proxy (canvas chats) and the
 * `/api/agent` sidebar agent both resolve URLs and API keys from here, so the two
 * always support the same providers.
 */
import type { LanguageModel } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { getDefaultModel, supportsTemperature } from '../../../src/services/providers/models';
import type { AgentLLMSettings } from '../../../src/services/agent/types';

/** Which AI SDK client the agent uses for a provider. */
export type AgentSdk = 'anthropic' | 'openai' | 'google' | 'openai-compatible';

export interface ProviderProxyConfig {
  url: string;
  authHeader: (key: string) => Record<string, string>;
  envKey: string;
  /** Request headers passed through to the provider unchanged when present. */
  forwardHeaders?: string[];
  /** Per-region URLs, picked by the `x-llm-region` request header (only these hosts are allowed). */
  regionUrls?: Record<string, string>;
  /** Env var holding a full chat completions URL that overrides `url` / `regionUrls`. */
  urlEnv?: string;
  agentSdk: AgentSdk;
}

export const providerConfig: Record<string, ProviderProxyConfig> = {
  anthropic: {
    url: 'https://api.anthropic.com/v1/messages',
    authHeader: (key) => ({ 'x-api-key': key, 'anthropic-version': '2026-10-21' }),
    envKey: 'ANTHROPIC_API_KEY',
    forwardHeaders: ['anthropic-beta'],
    agentSdk: 'anthropic',
  },
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'OPENAI_API_KEY',
    agentSdk: 'openai',
  },
  gemini: {
    // Gemini API's OpenAI-compatible Chat Completions endpoint (canvas chats).
    // The agent uses the native Gemini API, which round-trips thought signatures on tool calls.
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'GEMINI_API_KEY',
    agentSdk: 'google',
  },
  deepseek: {
    url: 'https://api.deepseek.com/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'DEEPSEEK_API_KEY',
    agentSdk: 'openai-compatible',
  },
  qwen: {
    // Alibaba Cloud Model Studio (DashScope) OpenAI-compatible mode; keys are regional
    url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    regionUrls: {
      cn: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      intl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
    },
    urlEnv: 'DASHSCOPE_BASE_URL',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'DASHSCOPE_API_KEY',
    agentSdk: 'openai-compatible',
  },
  fireworks: {
    url: 'https://api.fireworks.ai/inference/v1/chat/completions',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    envKey: 'FIREWORKS_API_KEY',
    agentSdk: 'openai-compatible',
  },
};

type Env = Record<string, string | undefined>;

export function resolveProviderUrl(cfg: ProviderProxyConfig, region: string | undefined, env: Env = process.env): string {
  const override = cfg.urlEnv ? env[cfg.urlEnv] : undefined;
  if (override) return override;
  return (region && cfg.regionUrls?.[region]) || cfg.url;
}

/** The key from Settings (sent as `x-api-key`) wins; otherwise the server's env key. */
export function resolveApiKey(cfg: ProviderProxyConfig, requestKey: string | undefined, env: Env = process.env): string | undefined {
  return requestKey || env[cfg.envKey] || undefined;
}

/** Same rules as the canvas custom provider: accepts a base URL or a full chat completions URL. */
export function customBaseUrl(endpoint: string): string {
  const trimmed = endpoint.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) return trimmed.slice(0, -'/chat/completions'.length);
  if (trimmed.endsWith('/v1')) return trimmed;
  return `${trimmed}/v1`;
}

/** Turns a provider's chat/messages URL into the base URL the AI SDK clients expect. */
function sdkBaseUrl(url: string): string {
  return url.replace(/\/(chat\/completions|messages)\/?$/, '');
}

export type { AgentLLMSettings };

export interface AgentTarget {
  providerId: string;
  sdk: AgentSdk;
  baseURL: string;
  apiKey: string | undefined;
  model: string;
  temperature?: number;
}

export type AgentTargetResult =
  | { ok: true; target: AgentTarget }
  | { ok: false; code: 'mock' | 'unknown_provider' | 'missing_key' | 'missing_endpoint' | 'missing_model'; message: string };

/**
 * Resolves which provider, model, URL and key the agent uses for a request, from the
 * user's Settings and the server env, exactly like `/api/llm` does for canvas chats.
 */
export function resolveAgentTarget(settings: AgentLLMSettings, requestKey: string | undefined, env: Env = process.env): AgentTargetResult {
  const { providerId } = settings;
  const temperatureFor = (model: string): number | undefined =>
    typeof settings.temperature === 'number' && supportsTemperature(providerId, model) ? settings.temperature : undefined;

  if (providerId === 'mock') {
    return {
      ok: false,
      code: 'mock',
      message: 'The assistant needs a real LLM provider. Pick one in Settings (the Mock provider only simulates chat replies).',
    };
  }

  if (providerId === 'custom') {
    // A server-pinned custom endpoint wins, so a public deployment never fetches user-supplied URLs.
    const pinned = env.AGENT_CUSTOM_BASE_URL;
    if (!pinned && env.VERCEL) {
      // On a hosted deployment the BFF would otherwise fetch any URL a visitor types.
      return { ok: false, code: 'missing_endpoint', message: 'This deployment does not allow custom agent endpoints. The server can pin one with AGENT_CUSTOM_BASE_URL.' };
    }
    const endpoint = pinned || settings.endpoint;
    if (!endpoint || !/^https?:\/\//.test(endpoint)) {
      return { ok: false, code: 'missing_endpoint', message: 'Set an http(s) endpoint for the Custom provider in Settings.' };
    }
    const model = settings.model?.trim();
    if (!model) return { ok: false, code: 'missing_model', message: 'Set a model for the Custom provider in Settings.' };
    return {
      ok: true,
      target: {
        providerId,
        sdk: 'openai-compatible',
        baseURL: env.AGENT_CUSTOM_BASE_URL ? env.AGENT_CUSTOM_BASE_URL.replace(/\/+$/, '') : customBaseUrl(endpoint),
        // The server key only ever goes to the server-pinned endpoint, never to a URL from Settings.
        apiKey: requestKey || (pinned ? env.AGENT_CUSTOM_API_KEY : undefined) || undefined,
        model,
        temperature: temperatureFor(model),
      },
    };
  }

  const cfg = providerConfig[providerId];
  if (!cfg) return { ok: false, code: 'unknown_provider', message: `Unknown provider: ${providerId || 'none'}` };

  const apiKey = resolveApiKey(cfg, requestKey, env);
  if (!apiKey) {
    return {
      ok: false,
      code: 'missing_key',
      message: `Missing API key. Configure it in Settings or set ${cfg.envKey} on the server.`,
    };
  }

  const model = settings.model?.trim() || getDefaultModel(providerId) || '';
  const baseURL = cfg.agentSdk === 'google'
    ? 'https://generativelanguage.googleapis.com/v1beta'
    : sdkBaseUrl(resolveProviderUrl(cfg, settings.region, env));

  return {
    ok: true,
    target: { providerId, sdk: cfg.agentSdk, baseURL, apiKey, model, temperature: temperatureFor(model) },
  };
}

/** Builds the AI SDK model for a resolved target. */
export function createAgentModel(target: AgentTarget): LanguageModel {
  const { sdk, baseURL, apiKey, model } = target;
  switch (sdk) {
    case 'anthropic':
      return createAnthropic({ apiKey, baseURL })(model);
    case 'openai':
      // Responses API: current GPT models need it for tool calling.
      return createOpenAI({ apiKey, baseURL }).responses(model);
    case 'google':
      return createGoogleGenerativeAI({ apiKey, baseURL })(model);
    case 'openai-compatible':
      return createOpenAICompatible({ name: target.providerId, apiKey, baseURL })(model);
  }
}
