import { describe, it, expect, beforeEach, vi } from 'vitest';

// Minimal window with an in-memory localStorage so the persist middleware is active
// in the node test environment (zustand's default storage reads window.localStorage).
const savedSettings = vi.hoisted(() => {
  const data = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
  };
  return data;
});
import { migrateLLMConfig, useSettingsStore } from '../settingsStore';

const INITIAL_CONFIG = {
  providerId: 'mock',
    providerName: 'Mock',
  endpoint: 'https://api.openai.com/v1',
  apiKey: '',
  model: 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 2048,
  mockDelay: 30,
};

beforeEach(() => {
  useSettingsStore.setState({
    llmConfig: { ...INITIAL_CONFIG },
    showMinimap: true,
    snapToGrid: false,
    showSystemPrompts: false,
    showSettings: false,
  });
});

describe('settingsStore', () => {
  describe('updateLLMConfig', () => {
    it('merges partial config updates', () => {
      useSettingsStore.getState().updateLLMConfig({ temperature: 0.9 });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.temperature).toBe(0.9);
      expect(config.providerId).toBe('mock'); // unchanged
      expect(config.model).toBe('gpt-4o-mini'); // unchanged
    });

    it('sets OpenAI defaults when switching to openai provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'openai' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.providerId).toBe('openai');
      expect(config.model).toBe('gpt-6.2-sol');
    });

    it('sets Anthropic defaults when switching to anthropic provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'anthropic' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.providerId).toBe('anthropic');
      expect(config.model).toBe('claude-opus-5-5');
    });

    it('sets Gemini defaults when switching to gemini provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'gemini' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('gemini-4-hydrogen');
      expect(config.endpoint).toBe(
        'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
      );
    });

    it('sets DeepSeek defaults when switching to deepseek provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'deepseek' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('deepseek-flash');
      expect(config.endpoint).toBe('https://api.deepseek.com/chat/completions');
    });

    it('starts Qwen on the Beijing region for Chinese-language users', () => {
      useSettingsStore.setState({ language: 'zh' });
      useSettingsStore.getState().updateLLMConfig({ providerId: 'qwen' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('qwen3.7-plus');
      expect(config.region).toBe('cn');
    });

    it('starts Qwen on the international region otherwise, and keeps a chosen region', () => {
      useSettingsStore.setState({ language: 'en' });
      useSettingsStore.getState().updateLLMConfig({ providerId: 'qwen' });
      expect(useSettingsStore.getState().llmConfig.region).toBe('intl');

      useSettingsStore.getState().updateLLMConfig({ providerId: 'openai' });
      useSettingsStore.getState().updateLLMConfig({ region: 'cn' });
      useSettingsStore.getState().updateLLMConfig({ providerId: 'qwen' });
      expect(useSettingsStore.getState().llmConfig.region).toBe('cn');
    });

    it('sets Fireworks defaults when switching to fireworks provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'fireworks' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('accounts/fireworks/models/deepseek-v4p1-flash');
      expect(config.endpoint).toBe('https://api.fireworks.ai/inference/v1/chat/completions');
    });

    it('clears model and endpoint when switching to custom', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'custom' });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('');
      expect(config.endpoint).toBe('');
    });

    it('does not override model when staying on the same provider', () => {
      useSettingsStore.getState().updateLLMConfig({ providerId: 'openai' });
      useSettingsStore.getState().updateLLMConfig({ model: 'gpt-4o' });

      // Updating non-provider fields should not reset model
      useSettingsStore.getState().updateLLMConfig({ temperature: 0.5 });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.model).toBe('gpt-4o');
    });

    it('does not apply provider defaults for unknown providers', () => {
      useSettingsStore.getState().updateLLMConfig({
        providerId: 'custom-provider',
        model: 'custom-model',
      });
      const config = useSettingsStore.getState().llmConfig;
      expect(config.providerId).toBe('custom-provider');
      expect(config.model).toBe('custom-model');
    });
  });

  describe('toggleMinimap', () => {
    it('toggles minimap from true to false', () => {
      expect(useSettingsStore.getState().showMinimap).toBe(true);
      useSettingsStore.getState().toggleMinimap();
      expect(useSettingsStore.getState().showMinimap).toBe(false);
    });

    it('toggles minimap from false to true', () => {
      useSettingsStore.getState().toggleMinimap(); // true → false
      useSettingsStore.getState().toggleMinimap(); // false → true
      expect(useSettingsStore.getState().showMinimap).toBe(true);
    });
  });

  describe('snapToGrid', () => {
    it('is off by default and toggles on and off', () => {
      expect(useSettingsStore.getState().snapToGrid).toBe(false);
      useSettingsStore.getState().toggleSnapToGrid();
      expect(useSettingsStore.getState().snapToGrid).toBe(true);
      useSettingsStore.getState().toggleSnapToGrid();
      expect(useSettingsStore.getState().snapToGrid).toBe(false);
    });

    it('is included in the persisted settings', () => {
      useSettingsStore.getState().toggleSnapToGrid();
      const persisted = useSettingsStore.persist.getOptions().partialize?.(useSettingsStore.getState());
      expect(persisted).toMatchObject({ snapToGrid: true });
    });

    it('keeps the default when rehydrating settings saved before the field existed', async () => {
      savedSettings.set(
        'caudalflow-settings',
        JSON.stringify({
          state: { llmConfig: { ...INITIAL_CONFIG }, showMinimap: false },
          version: 1,
        })
      );
      await useSettingsStore.persist.rehydrate();
      expect(useSettingsStore.getState().showMinimap).toBe(false);
      expect(useSettingsStore.getState().snapToGrid).toBe(false);
    });
  });

  describe('toggleSystemPrompts', () => {
    it('toggles system prompts visibility', () => {
      expect(useSettingsStore.getState().showSystemPrompts).toBe(false);
      useSettingsStore.getState().toggleSystemPrompts();
      expect(useSettingsStore.getState().showSystemPrompts).toBe(true);
      useSettingsStore.getState().toggleSystemPrompts();
      expect(useSettingsStore.getState().showSystemPrompts).toBe(false);
    });
  });

  describe('toggleSettings', () => {
    it('toggles settings panel visibility', () => {
      expect(useSettingsStore.getState().showSettings).toBe(false);
      useSettingsStore.getState().toggleSettings();
      expect(useSettingsStore.getState().showSettings).toBe(true);
    });
  });

  describe('setShowSettings', () => {
    it('sets settings visibility explicitly', () => {
      useSettingsStore.getState().setShowSettings(true);
      expect(useSettingsStore.getState().showSettings).toBe(true);
      useSettingsStore.getState().setShowSettings(false);
      expect(useSettingsStore.getState().showSettings).toBe(false);
    });
  });

  describe('setSystemPrompt', () => {
    it('updates the global system prompt', () => {
      useSettingsStore.getState().setSystemPrompt('Be brief.');
      expect(useSettingsStore.getState().systemPrompt).toBe('Be brief.');
    });
  });
});

describe('migrateLLMConfig', () => {
  it('moves a saved retired default model to the current default', () => {
    expect(migrateLLMConfig({ ...INITIAL_CONFIG, providerId: 'openai', model: 'gpt-4o-mini' }).model)
      .toBe('gpt-6.2-sol');
    expect(
      migrateLLMConfig({ ...INITIAL_CONFIG, providerId: 'anthropic', model: 'claude-sonnet-4-5-20250929' }).model
    ).toBe('claude-opus-5-5');
  });

  it('keeps a model the user chose', () => {
    const config = { ...INITIAL_CONFIG, providerId: 'anthropic', model: 'claude-haiku-5-5' };
    expect(migrateLLMConfig(config)).toBe(config);
  });

  it('leaves custom providers alone', () => {
    const config = { ...INITIAL_CONFIG, providerId: 'custom', model: 'gpt-4o-mini' };
    expect(migrateLLMConfig(config)).toBe(config);
  });
});
