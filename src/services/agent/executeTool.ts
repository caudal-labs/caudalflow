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
    return { ok: !NOT_FOUND.test(output), output, input: parsed.data };
  } catch (error) {
    return { ok: false, output: `${name} failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}
