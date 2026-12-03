import type { LLMProvider } from './types';
import { createChatCompletionsProvider } from './openai';

/**
 * Qwen, through Alibaba Cloud Model Studio's OpenAI-compatible Chat Completions API
 * (proxied by the BFF). The request carries the region, because Model Studio API keys
 * only work in the region they were created in.
 */
export const QwenProvider: LLMProvider = createChatCompletionsProvider('qwen', 'Qwen (Alibaba Cloud)');
