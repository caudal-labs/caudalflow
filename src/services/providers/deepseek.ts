import type { LLMProvider } from './types';
import { createChatCompletionsProvider } from './openai';

/** DeepSeek, through its OpenAI-compatible Chat Completions API (proxied by the BFF). */
export const DeepSeekProvider: LLMProvider = createChatCompletionsProvider('deepseek', 'DeepSeek');
