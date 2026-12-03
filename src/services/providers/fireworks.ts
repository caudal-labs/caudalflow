import type { LLMProvider } from './types';
import { createChatCompletionsProvider } from './openai';

/**
 * Fireworks AI, through its OpenAI-compatible Chat Completions API (proxied by the BFF).
 * Hosts open models such as DeepSeek, Kimi, Qwen and GLM; model IDs look like
 * `accounts/fireworks/models/<model>`.
 */
export const FireworksProvider: LLMProvider = createChatCompletionsProvider('fireworks', 'Fireworks AI');
