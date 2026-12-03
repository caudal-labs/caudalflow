// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// settingsStore subscribes to matchMedia at import time; jsdom does not provide it
vi.hoisted(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }),
  });
});

import { streamChat, generateTitle, getUserSystemPrompt } from '../llm';
import { useSettingsStore } from '../../stores/settingsStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import type { ChatMessage } from '../../types/chat';

const WS_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_WS_ID = '22222222-2222-4222-8222-222222222222';

const fetchMock = vi.fn();

function emptyStreamResponse() {
  return {
    ok: true,
    body: { getReader: () => ({ read: async () => ({ done: true, value: undefined }) }) },
  };
}

function setPrompts(globalPrompt: string, workspacePrompt?: string) {
  useSettingsStore.setState({ systemPrompt: globalPrompt });
  useWorkspaceStore.setState({
    activeWorkspaceId: WS_ID,
    workspaces: [
      { id: WS_ID, name: 'Active', createdAt: 0, updatedAt: 0, systemPrompt: workspacePrompt },
      { id: OTHER_WS_ID, name: 'Other', createdAt: 0, updatedAt: 0, systemPrompt: 'OTHER WS' },
    ],
  });
}

function selectProvider(providerId: string) {
  useSettingsStore.setState({
    llmConfig: { ...useSettingsStore.getState().llmConfig, providerId, model: 'test-model' },
  });
}

const chatMessages: ChatMessage[] = [
  { id: 'system', role: 'system', content: 'INTERNAL PROMPT', timestamp: 0 },
  { id: 'u1', role: 'user', content: 'Hello', timestamp: 1 },
];

function runStreamChat(messages: ChatMessage[]): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    streamChat(
      messages,
      {
        onToken: () => {},
        onDone: () => resolve(JSON.parse(fetchMock.mock.calls[0][1].body)),
        onError: reject,
      },
      new AbortController().signal
    );
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => emptyStreamResponse());
  vi.stubGlobal('fetch', fetchMock);
  localStorage.clear();
  setPrompts('', undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getUserSystemPrompt', () => {
  it('combines the global prompt and the active workspace prompt', () => {
    setPrompts('GLOBAL', 'WORKSPACE');
    expect(getUserSystemPrompt()).toBe('GLOBAL\n\nWORKSPACE');
  });

  it('is empty when neither is set', () => {
    expect(getUserSystemPrompt()).toBe('');
  });
});

describe('streamChat request payload', () => {
  it('Anthropic: sends internal + global + workspace prompts as the top-level system field', async () => {
    selectProvider('anthropic');
    setPrompts('GLOBAL', 'WORKSPACE');
    const body = await runStreamChat(chatMessages);
    expect(body.system).toBe('INTERNAL PROMPT\n\nGLOBAL\n\nWORKSPACE');
    expect(body.messages).toEqual([{ role: 'user', content: 'Hello' }]);
  });

  it('OpenAI: sends the combined prompt as the leading system message', async () => {
    selectProvider('openai');
    setPrompts('GLOBAL', 'WORKSPACE');
    const body = await runStreamChat(chatMessages);
    expect(body.messages).toEqual([
      { role: 'system', content: 'INTERNAL PROMPT\n\nGLOBAL\n\nWORKSPACE' },
      { role: 'user', content: 'Hello' },
    ]);
  });

  it('custom provider: also receives the combined prompt', async () => {
    selectProvider('custom');
    useSettingsStore.setState({
      llmConfig: { ...useSettingsStore.getState().llmConfig, endpoint: 'https://example.test/v1' },
    });
    setPrompts('GLOBAL', '');
    const body = await runStreamChat(chatMessages);
    expect((body.messages as Array<{ content: string }>)[0].content).toBe(
      'INTERNAL PROMPT\n\nGLOBAL'
    );
  });

  it('leaves the internal system prompt untouched when no user prompts are set', async () => {
    selectProvider('openai');
    const body = await runStreamChat(chatMessages);
    expect(body.messages).toEqual([
      { role: 'system', content: 'INTERNAL PROMPT' },
      { role: 'user', content: 'Hello' },
    ]);
  });

  it('does not modify the caller messages (stored conversation stays clean)', async () => {
    selectProvider('openai');
    setPrompts('GLOBAL', 'WORKSPACE');
    await runStreamChat(chatMessages);
    expect(chatMessages[0].content).toBe('INTERNAL PROMPT');
  });
});

describe('generateTitle (internal utility call)', () => {
  it('does not receive the user system prompts', async () => {
    selectProvider('anthropic');
    setPrompts('GLOBAL', 'WORKSPACE');
    generateTitle('Hello', 'Hi there', () => {});
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.system).toContain('Generate a concise 3-6 word title');
    expect(body.system).not.toContain('GLOBAL');
    expect(body.system).not.toContain('WORKSPACE');
  });

  it('leaves room for reasoning and asks for low effort', async () => {
    useSettingsStore.setState({
      llmConfig: { ...useSettingsStore.getState().llmConfig, providerId: 'anthropic', model: 'claude-opus-5-5' },
    });
    generateTitle('Hello', 'Hi there', () => {});
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.max_tokens).toBe(1024);
    expect(body.output_config).toEqual({ effort: 'low' });
  });
});

describe('persisted data saved before system prompts existed', () => {
  it('loads old settings and workspaces and treats the prompts as empty', async () => {
    localStorage.setItem(
      'caudalflow-settings',
      JSON.stringify({
        state: {
          llmConfig: { ...useSettingsStore.getState().llmConfig, providerId: 'openai' },
          showMinimap: false,
          language: 'en',
          theme: 'dark',
        },
        version: 0,
      })
    );
    localStorage.setItem(
      'caudalflow-workspaces',
      JSON.stringify({
        state: {
          workspaces: [{ id: WS_ID, name: 'Old Workspace', createdAt: 1, updatedAt: 1 }],
          activeWorkspaceId: WS_ID,
        },
        version: 2,
      })
    );

    await useSettingsStore.persist.rehydrate();
    await useWorkspaceStore.persist.rehydrate();

    expect(useSettingsStore.getState().showMinimap).toBe(false);
    expect(useSettingsStore.getState().systemPrompt).toBe('');
    expect(useWorkspaceStore.getState().getActiveWorkspace()?.name).toBe('Old Workspace');
    expect(getUserSystemPrompt()).toBe('');

    const body = await runStreamChat(chatMessages);
    expect(body.messages).toEqual([
      { role: 'system', content: 'INTERNAL PROMPT' },
      { role: 'user', content: 'Hello' },
    ]);
  });
});
