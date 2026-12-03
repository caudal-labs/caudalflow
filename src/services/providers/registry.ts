import type { LLMProvider } from './types';
import { MockProvider } from './mock';
import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';
import { GeminiProvider } from './gemini';
import { DeepSeekProvider } from './deepseek';
import { QwenProvider } from './qwen';
import { FireworksProvider } from './fireworks';
import { CustomProvider } from './custom';

const providers = new Map<string, LLMProvider>();

function register(provider: LLMProvider) {
  providers.set(provider.id, provider);
}

register(MockProvider);
register(OpenAIProvider);
register(AnthropicProvider);
register(GeminiProvider);
register(DeepSeekProvider);
register(QwenProvider);
register(FireworksProvider);
register(CustomProvider);

export function getProvider(id: string): LLMProvider | undefined {
  return providers.get(id);
}

export function listProviders(): LLMProvider[] {
  return Array.from(providers.values());
}
