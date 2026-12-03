import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useFlowStore } from '../../../stores/flowStore';
import { useChatStore } from '../../../stores/chatStore';
import { executeAgentTool } from '../executeTool';
import { AGENT_TOOLS, RENDER_TOOLS } from '../tools';

beforeEach(() => {
  useFlowStore.setState({ nodes: [], edges: [] });
  useChatStore.setState({ conversations: {}, activeNodeContext: null });
});

function createdId(output: string): string {
  return /^created (?:merge node|node|branch) (\S+)/.exec(output)?.[1] ?? '';
}

describe('executeAgentTool', () => {
  it('builds a chat, branches and a merge on the canvas', () => {
    const root = executeAgentTool('createChatNode', { topic: 'Rome', initialAssistantMessage: 'Many causes.' });
    expect(root.ok).toBe(true);
    const rootId = createdId(root.output);
    expect(useChatStore.getState().getMessages(rootId).at(-1)?.content).toBe('Many causes.');

    const a = executeAgentTool('createBranchFromNode', { parentNodeId: rootId, topic: 'Economy', assistantMessage: 'Debasement.' });
    const b = executeAgentTool('createBranchFromNode', { parentNodeId: rootId, topic: 'Military' });
    const merge = executeAgentTool('mergeChatNodes', {
      nodeIds: [createdId(a.output), createdId(b.output)],
      topic: 'Verdict',
      mergeAction: 'Synthesize',
    });

    expect(merge.ok).toBe(true);
    expect(useFlowStore.getState().nodes).toHaveLength(4);
    expect(useFlowStore.getState().edges).toHaveLength(4);
  });

  it('asks the model to seed an empty node it renamed, created or branched from', () => {
    const starter = createdId(executeAgentTool('createChatNode', { topic: 'New Chat' }).output);

    const renamed = executeAgentTool('updateChatNode', { nodeId: starter, topic: 'Why did Rome fall?' });
    expect(renamed.ok).toBe(true);
    expect(renamed.output).toContain(`node ${starter} has no messages yet`);
    expect(renamed.output).toContain('appendNodeMessage');

    const branched = executeAgentTool('createBranchFromNode', { parentNodeId: starter, topic: 'Economy', assistantMessage: 'Debasement.' });
    expect(branched.output).toContain(`node ${starter} has no messages yet`);

    executeAgentTool('appendNodeMessage', { nodeId: starter, role: 'user', content: 'Why did Rome fall?' });
    executeAgentTool('appendNodeMessage', { nodeId: starter, role: 'assistant', content: 'Many causes.' });
    const again = executeAgentTool('createBranchFromNode', { parentNodeId: starter, topic: 'Military', assistantMessage: 'Overstretch.' });
    expect(again.output).not.toContain('no messages yet');
    expect(executeAgentTool('updateChatNode', { nodeId: starter, color: '#22c55e' }).output).not.toContain('no messages yet');
  });

  it('does not nag about nodes created with content', () => {
    expect(executeAgentTool('createChatNode', { topic: 'Rome', initialAssistantMessage: 'Many causes.' }).output)
      .not.toContain('no messages yet');
  });

  it('rejects unknown tools and invalid arguments without touching the canvas', () => {
    expect(executeAgentTool('dropDatabase', {})).toMatchObject({ ok: false, output: 'Unknown tool: dropDatabase' });
    const invalid = executeAgentTool('mergeChatNodes', { nodeIds: ['only-one'], topic: 't', mergeAction: 'm' });
    expect(invalid.ok).toBe(false);
    expect(invalid.output).toContain('nodeIds');
    expect(useFlowStore.getState().nodes).toHaveLength(0);
  });

  it('marks handler "not found" results as failures', () => {
    expect(executeAgentTool('deleteChatNode', { nodeId: 'missing' }).ok).toBe(false);
  });

  it('focuses a node with setCenter', () => {
    const id = createdId(executeAgentTool('createChatNode', { topic: 'A' }).output);
    const setCenter = vi.fn();
    expect(executeAgentTool('focusChatNode', { nodeId: id }, { setCenter }).ok).toBe(true);
    expect(setCenter).toHaveBeenCalledOnce();
  });

  it('render tools only acknowledge and return the parsed input for the card', () => {
    for (const name of RENDER_TOOLS) expect(Object.keys(AGENT_TOOLS)).toContain(name);
    const result = executeAgentTool('renderChart', { data: [{ name: 'a', value: 1 }] });
    expect(result).toMatchObject({ ok: true, input: { data: [{ name: 'a', value: 1 }] } });
    expect(useFlowStore.getState().nodes).toHaveLength(0);
  });
});
