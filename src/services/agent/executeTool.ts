import {
  focusNode,
  handleAppendNodeMessage,
  handleCreateBranchFromNode,
  handleCreateChatNode,
  handleDeleteChatNode,
  handleHighlightWorkspaceFinding,
  handleMergeChatNodes,
  handleUpdateChatNode,
} from '../../components/copilot/canvasHandlers';
import type { SetCenterFn } from '../../utils/focusNode';
import { useChatStore } from '../../stores/chatStore';
import { AGENT_TOOLS, isAgentToolName } from './tools';
import type { AgentToolInput, AgentToolName } from './tools';

export interface ToolOutcome {
  ok: boolean;
  /** Sent back to the model as the tool result. */
  output: string;
  /** Parsed arguments (only when valid), for rendering cards. */
  input?: unknown;
}

export interface ToolContext {
  setCenter?: SetCenterFn;
}

type Handlers = { [N in AgentToolName]: (input: AgentToolInput<N>, ctx: ToolContext) => string };

const NOT_FOUND = /was not found|at least two valid/;

const handlers: Handlers = {
  createChatNode: (input) => handleCreateChatNode(input),
  createBranchFromNode: (input) => handleCreateBranchFromNode(input),
  mergeChatNodes: (input) => handleMergeChatNodes(input),
  appendNodeMessage: (input) => handleAppendNodeMessage(input),
  deleteChatNode: (input) => handleDeleteChatNode(input.nodeId),
  updateChatNode: (input) => handleUpdateChatNode(input),
  focusChatNode: (input, ctx) =>
    ctx.setCenter && focusNode(input.nodeId, ctx.setCenter)
      ? `focused node ${input.nodeId}`
      : `node ${input.nodeId} was not found`,
  highlightWorkspaceFinding: (input) =>
    handleHighlightWorkspaceFinding({ ...input, sourceNodeIds: input.sourceNodeIds ?? [] }),
  renderNodePreview: () => 'rendered node preview in the chat',
  renderMergePlan: () => 'rendered merge plan in the chat',
  renderBranchProposal: () => 'rendered branch proposal in the chat',
  renderChart: () => 'rendered chart in the chat',
};

/** Node a tool call leaves the agent responsible for: the one it renamed, created, or branched from. */
function nodeToCheck(name: AgentToolName, input: Record<string, unknown>, output: string): string | undefined {
  if (name === 'updateChatNode' && typeof input.topic === 'string') return input.nodeId as string;
  if (name === 'createBranchFromNode') return input.parentNodeId as string;
  if (name === 'createChatNode') return /^created node (\S+)/.exec(output)?.[1];
  return undefined;
}

/**
 * Tells the model when a node it is building on has no messages, e.g. the starter "New Chat"
 * it renamed into the root question, so it seeds the node instead of leaving an empty card.
 */
export function emptyNodeHint(name: AgentToolName, input: Record<string, unknown>, output: string): string {
  const id = nodeToCheck(name, input, output);
  if (!id || useChatStore.getState().getMessages(id).some((m) => m.role !== 'system')) return '';
  return ` Note: node ${id} has no messages yet. Seed it now with appendNodeMessage: the user question (role "user"), then a real answer (role "assistant").`;
}

/** Validates a tool call from the model and runs it against the live canvas stores. */
export function executeAgentTool(name: string, rawInput: unknown, ctx: ToolContext = {}): ToolOutcome {
  if (!isAgentToolName(name)) return { ok: false, output: `Unknown tool: ${name}` };

  const parsed = AGENT_TOOLS[name].inputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`);
    return { ok: false, output: `Invalid arguments for ${name}: ${issues.join('; ')}` };
  }

  try {
    const run = handlers[name] as (input: unknown, ctx: ToolContext) => string;
    const output = run(parsed.data, ctx);
    const ok = !NOT_FOUND.test(output);
    const hint = ok ? emptyNodeHint(name, parsed.data as Record<string, unknown>, output) : '';
    return { ok, output: output + hint, input: parsed.data };
  } catch (error) {
    return { ok: false, output: `${name} failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}
