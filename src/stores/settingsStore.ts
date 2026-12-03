import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import i18n from '../i18n';
import type { LLMConfig } from '../types/chat';
import { getDefaultModel, RETIRED_DEFAULT_MODELS } from '../services/providers/models';

const PROVIDER_ENDPOINTS: Record<string, string> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  anthropic: 'https://api.anthropic.com/v1/messages',
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  deepseek: 'https://api.deepseek.com/chat/completions',
  qwen: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
  fireworks: 'https://api.fireworks.ai/inference/v1/chat/completions',
};

/** Moves a saved config off a retired built-in default model onto the current default. */
export function migrateLLMConfig(config: LLMConfig): LLMConfig {
  const retired = RETIRED_DEFAULT_MODELS[config.providerId] ?? [];
  const current = getDefaultModel(config.providerId);
  if (current && retired.includes(config.model)) {
    return { ...config, model: current };
  }
  return config;
}

type Theme = 'light' | 'dark' | 'system';

interface SettingsState {
  llmConfig: LLMConfig;
  showMinimap: boolean;
  /** Snap dragged nodes to the 20px canvas grid. */
  snapToGrid: boolean;
  showSystemPrompts: boolean;
  showSettings: boolean;
  welcomeDismissed: boolean;
  language: string;
  theme: Theme;
  selectMode: boolean;
  /** Global system prompt applied to every chat reply, before the workspace prompt. */
  systemPrompt: string;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  toggleMinimap: () => void;
  toggleSnapToGrid: () => void;
  toggleSystemPrompts: () => void;
  toggleSettings: () => void;
  setShowSettings: (show: boolean) => void;
  dismissWelcome: () => void;
  setLanguage: (lang: string) => void;
  setTheme: (theme: Theme) => void;
  setSelectMode: (selectMode: boolean) => void;
  toggleSelectMode: () => void;
  setSystemPrompt: (prompt: string) => void;
}

/** The part of the settings saved to localStorage. */
type PersistedSettings = Pick<
  SettingsState,
  | 'llmConfig'
  | 'showMinimap'
  | 'snapToGrid'
  | 'showSystemPrompts'
  | 'welcomeDismissed'
  | 'language'
  | 'theme'
  | 'selectMode'
  | 'systemPrompt'
>;

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'dark';
}

function applyTheme(theme: Theme) {
  const resolvedTheme = theme === 'system' ? getSystemTheme() : theme;
  document.documentElement.setAttribute('data-theme', resolvedTheme);
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      llmConfig: {
        providerId: 'mock',
        providerName: 'Mock',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: '',
        model: getDefaultModel('openai') ?? '',
        temperature: 0.7,
        maxTokens: 2048,
        mockDelay: 30,
      },
      showMinimap: true,
      snapToGrid: false,
      showSystemPrompts: false,
      showSettings: false,
      welcomeDismissed: false,
      language: 'en',
      theme: 'dark',
      selectMode: false,
      systemPrompt: '',

      updateLLMConfig: (config) => {
        const current = get().llmConfig;
        const merged = { ...current, ...config };

        // When switching providers, set sensible defaults for endpoint and model
        if (config.providerId && config.providerId !== current.providerId) {
          if (config.providerId === 'custom') {
            merged.model = '';
            merged.endpoint = '';
          } else {
            const model = getDefaultModel(config.providerId);
            if (model) merged.model = model;
            const endpoint = PROVIDER_ENDPOINTS[config.providerId];
            if (endpoint) merged.endpoint = endpoint;
          }
          // Model Studio keys are regional: start Chinese-language users on Beijing
          if (config.providerId === 'qwen' && !config.region && !merged.region) {
            merged.region = get().language === 'zh' ? 'cn' : 'intl';
          }
        }

        set({ llmConfig: merged });
      },

      toggleMinimap: () => set({ showMinimap: !get().showMinimap }),

      toggleSnapToGrid: () => set({ snapToGrid: !get().snapToGrid }),

      toggleSystemPrompts: () => set({ showSystemPrompts: !get().showSystemPrompts }),

      toggleSettings: () => set({ showSettings: !get().showSettings }),

      setShowSettings: (show) => set({ showSettings: show }),

      dismissWelcome: () => set({ welcomeDismissed: true }),

      setLanguage: (lang) => {
        set({ language: lang });
        i18n.changeLanguage(lang);
      },

      setTheme: (theme) => {
        set({ theme });
        applyTheme(theme);
      },

      setSelectMode: (selectMode) => set({ selectMode }),

      toggleSelectMode: () => set({ selectMode: !get().selectMode }),

      setSystemPrompt: (prompt) => set({ systemPrompt: prompt }),
    }),
    {
      name: 'caudalflow-settings',
      version: 1,
      migrate: (persisted, version) => {
        const state = persisted as PersistedSettings;
        if (version < 1 && state.llmConfig) {
          return { ...state, llmConfig: migrateLLMConfig(state.llmConfig) };
        }
        return state;
      },
      partialize: (state): PersistedSettings => ({
        llmConfig: state.llmConfig,
        showMinimap: state.showMinimap,
        snapToGrid: state.snapToGrid,
        showSystemPrompts: state.showSystemPrompts,
        welcomeDismissed: state.welcomeDismissed,
        language: state.language,
        theme: state.theme,
        selectMode: state.selectMode,
        systemPrompt: state.systemPrompt,
      }),
      onRehydrateStorage: () => (state) => {
        // Apply theme on app load
        if (state?.theme) {
          applyTheme(state.theme);
        }
      },
    }
  )
);

// Listen for system theme changes
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const currentTheme = useSettingsStore.getState().theme;
    if (currentTheme === 'system') {
      applyTheme('system');
    }
  });
}
