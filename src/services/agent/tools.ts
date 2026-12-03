/**
 * The canvas tools the sidebar agent can call. Shared by the BFF (which offers them
 * to the model, without server-side `execute`) and the browser (which validates the
 * arguments and runs them against the live stores in `executeTool.ts`).
 */
import { z } from 'zod';

const nodeId = z.string().describe('Exact node id from the canvas state');

export const AGENT_TOOLS = {
  createChatNode: {
    description: 'Create a new standalone chat node on the canvas. Returns the new node id.',
    inputSchema: z.object({
      topic: z.string().describe('Short title for the node'),
      initialAssistantMessage: z.string().optional().describe('Assistant message to seed the conversation with'),
      label: z.string().optional(),
      color: z.string().optional().describe('CSS color, e.g. #22c55e'),
    }),
  },
  createBranchFromNode: {
    description:
      'Create a child branch from an existing node, optionally seeded with a user prompt and an assistant reply. Returns the new node id.',
    inputSchema: z.object({
      parentNodeId: nodeId,
      topic: z.string(),
      branchText: z.string().optional().describe('Text the branch explores; shown on the edge'),
      prompt: z.string().optional().describe('User question to seed the branch with'),
      assistantMessage: z.string().optional().describe('Assistant answer to seed the branch with'),
    }),
  },
  mergeChatNodes: {
    description: 'Create a merge node from two or more existing nodes, connected by labeled edges. Returns the new node id.',
    inputSchema: z.object({
      nodeIds: z.array(nodeId).min(2),
      topic: z.string(),
      mergeAction: z.string().describe('What the merge does, e.g. "Synthesize", "Compare"'),
      assistantSummary: z.string().optional().describe('The synthesized answer shown in the merge node'),
    }),
  },
  appendNodeMessage: {
    description:
      'Append a user or assistant message to an existing node. Set triggeredBy to the source node id for cross-node updates.',
    inputSchema: z.object({
      nodeId,
      role: z.enum(['user', 'assistant']),
      content: z.string(),
      triggeredBy: z.string().optional(),
    }),
  },
  deleteChatNode: {
    description: 'Delete a chat node, e.g. sibling branches the user no longer wants.',
    inputSchema: z.object({ nodeId }),
  },
  updateChatNode: {
    description: 'Rename, label, color, or collapse a chat node.',
    inputSchema: z.object({
      nodeId,
      topic: z.string().optional(),
      label: z.string().nullable().optional(),
      color: z.string().nullable().optional(),
      collapsed: z.boolean().optional(),
    }),
  },
  focusChatNode: {
    description: 'Pan and zoom the canvas to a node.',
    inputSchema: z.object({ nodeId }),
  },
  highlightWorkspaceFinding: {
    description: 'Create a concise finding node, linked to the nodes it came from.',
    inputSchema: z.object({
      title: z.string(),
      finding: z.string(),
      sourceNodeIds: z.array(z.string()).optional(),
    }),
  },
  renderNodePreview: {
    description: 'Show an inline preview card for a canvas node in the assistant chat.',
    inputSchema: z.object({
      nodeId,
      title: z.string().optional(),
      summary: z.string().optional(),
    }),
  },
  renderMergePlan: {
    description: 'Show an inline merge plan card in the assistant chat before or while merging.',
    inputSchema: z.object({
      title: z.string(),
      nodeIds: z.array(z.string()),
      rationale: z.string().optional(),
      steps: z.array(z.string()).optional(),
    }),
  },
  renderBranchProposal: {
    description: 'Show an inline branch proposal card when suggesting parallel directions, before creating branches.',
    inputSchema: z.object({
      parentNodeId: z.string().optional(),
      parentTopic: z.string().optional(),
      rationale: z.string().optional(),
      options: z.array(z.object({ topic: z.string(), prompt: z.string().optional() })).optional(),
    }),
  },
  renderChart: {
    description:
      'Render a pie, bar, or line chart inline in the assistant chat. Always use this for charts or data visualizations; never write chart code.',
    inputSchema: z.object({
      chartType: z.enum(['pie', 'bar', 'line']).optional(),
      title: z.string().optional(),
      data: z.array(z.object({ name: z.string(), value: z.number() })),
    }),
  },
} as const;

export type AgentToolName = keyof typeof AGENT_TOOLS;

export type AgentToolInput<N extends AgentToolName> = z.infer<(typeof AGENT_TOOLS)[N]['inputSchema']>;

export function isAgentToolName(name: string): name is AgentToolName {
  return Object.prototype.hasOwnProperty.call(AGENT_TOOLS, name);
}

/** Tools that only render a card in the assistant chat and do not change the canvas. */
export const RENDER_TOOLS: ReadonlySet<AgentToolName> = new Set([
  'renderNodePreview',
  'renderMergePlan',
  'renderBranchProposal',
  'renderChart',
]);
