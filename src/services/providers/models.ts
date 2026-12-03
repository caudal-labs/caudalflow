/**
 * Model catalog and per-model API capabilities for the built-in providers.
 *
 * The model field in Settings stays free text, so users can type any model their
 * provider offers; this catalog only drives the defaults, the suggestions list and
 * which request parameters each model accepts.
 */

export interface ModelOption {
  id: string;
  label: string;
}

interface ProviderModels {
  defaultModel: string;
  models: ModelOption[];
}

export const MODEL_CATALOG: Record<string, ProviderModels> = {
  anthropic: {
    defaultModel: 'claude-opus-5-5',
    models: [
      { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' },
      { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
      { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
      { id: 'claude-fable-5-2', label: 'Claude Fable 5.2' },
    ],
  },
  openai: {
    defaultModel: 'gpt-6.2-sol',
    models: [
      { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol' },
      { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra' },
      { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra' },
      { id: 'gpt-6-luna', label: 'GPT-6 Luna' },
    ],
  },
  gemini: {
    defaultModel: 'gemini-4-hydrogen',
    models: [
      { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
      { id: 'gemini-4-neon', label: 'Gemini 4 Neon' },
      { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
    ],
  },
  deepseek: {
    defaultModel: 'deepseek-flash',
    models: [
      { id: 'deepseek-flash', label: 'DeepSeek V4.1 Flash' },
      { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
    ],
  },
  qwen: {
    defaultModel: 'qwen3.7-plus',
    models: [
      { id: 'qwen3.7-plus', label: 'Qwen3.7 Plus' },
      { id: 'qwen4-max', label: 'Qwen4 Max' },
      { id: 'qwen3.8-flash', label: 'Qwen3.8 Flash' },
    ],
  },
  fireworks: {
    defaultModel: 'accounts/fireworks/models/deepseek-v4p1-flash',
    models: [
      { id: 'accounts/fireworks/models/deepseek-v4p1-flash', label: 'DeepSeek V4.1 Flash' },
      { id: 'accounts/fireworks/models/deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
      { id: 'accounts/fireworks/models/kimi-k3p1-pro', label: 'Kimi K3.1 Pro' },
      { id: 'accounts/fireworks/models/kimi-k3', label: 'Kimi K3' },
      { id: 'accounts/fireworks/models/qwen4-max', label: 'Qwen4 Max' },
      { id: 'accounts/fireworks/models/glm-5p3', label: 'GLM-5.3' },
    ],
  },
};

/** Alibaba Cloud Model Studio regions; API keys only work in the region they were created in. */
export const QWEN_REGIONS = ['cn', 'intl'] as const;
export type QwenRegion = (typeof QWEN_REGIONS)[number];

/** Previous built-in defaults, replaced by the current default when settings load. */
export const RETIRED_DEFAULT_MODELS: Record<string, string[]> = {
  openai: ['gpt-4o-mini'],
  anthropic: ['claude-sonnet-4-5-20250929', 'claude-sonnet-4-20250514'],
};

export function getDefaultModel(providerId: string): string | undefined {
  return MODEL_CATALOG[providerId]?.defaultModel;
}

export function getModelOptions(providerId: string): ModelOption[] {
  return MODEL_CATALOG[providerId]?.models ?? [];
}

/** OpenAI models that reason before answering (they reject `temperature`). */
function isOpenAIReasoningModel(model: string): boolean {
  return /^(gpt-5|gpt-6|o\d)/.test(model);
}

/**
 * Whether a request for this model may carry `temperature`.
 * Current Claude models reject sampling parameters, as do OpenAI reasoning models.
 * Gemini and custom (OpenAI-compatible) servers accept it.
 */
export function supportsTemperature(providerId: string, model: string): boolean {
  if (providerId === 'anthropic') return false;
  if (providerId === 'openai') return !isOpenAIReasoningModel(model);
  return true;
}

/** Claude models that accept `output_config.effort`. */
export function anthropicSupportsEffort(model: string): boolean {
  return /^claude-(fable|mythos|opus|sonnet|haiku)-5/.test(model) ||
    /^claude-(opus-4-[678]|sonnet-4-6)/.test(model);
}

/** Claude models that take the server-side refusal fallback (`fallbacks: "default"`). */
export function anthropicSupportsFallback(model: string): boolean {
  return /^claude-(fable-5-[12]|opus-5-5|opus-5|sonnet-5-5)$/.test(model);
}

export const ANTHROPIC_FALLBACK_BETA = 'server-side-fallback-2026-07-01';

/** Name of the output-token limit field in a Chat Completions request. */
export function tokenLimitField(providerId: string): 'max_tokens' | 'max_completion_tokens' {
  // DeepSeek documents only `max_tokens`.
  return providerId === 'deepseek' ? 'max_tokens' : 'max_completion_tokens';
}

/**
 * Extra Chat Completions parameters for a short utility call (e.g. title generation):
 * keep reasoning short, or off where the provider allows it.
 */
export function utilityParams(providerId: string, model: string): Record<string, unknown> {
  switch (providerId) {
    case 'gemini':
      return { reasoning_effort: 'low' };
    case 'openai':
      return isOpenAIReasoningModel(model) ? { reasoning_effort: 'low' } : {};
    case 'deepseek':
      return { reasoning_effort: 'none' };
    case 'qwen':
      return /^qwen[34]/.test(model) ? { enable_thinking: false } : {};
    case 'fireworks':
      // Models whose Fireworks docs list 'none' as "thinking off"
      return /\/(deepseek-v4p1|kimi-k3|qwen3p8)/.test(model) ? { reasoning_effort: 'none' } : {};
    default:
      return {};
  }
}
