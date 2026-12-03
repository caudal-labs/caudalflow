import type { LLMProvider } from './types';
import { createChatCompletionsProvider } from './openai';

/**
 * Google Gemini, through the Gemini API's OpenAI-compatible Chat Completions endpoint
 * (proxied by the BFF, which holds the endpoint URL and adds the key).
 */
export const GeminiProvider: LLMProvider = createChatCompletionsProvider('gemini', 'Google Gemini');
