# CaudalFlow

Visual canvas for AI conversations — branch, explore in parallel, merge insights.

## Build & Run

```bash
# Frontend only (mock provider)
npm run dev            # Dev server at http://localhost:5173

# Real providers + sidebar agent: frontend + BFF
npm run dev:ui         # Frontend only (alias for vite); proxies /api/llm and /api/agent to BFF_URL (default :4000)
npm run dev:bff        # BFF server at http://localhost:4000 (loads apps/bff/.env if present)

# Quality
npm run build          # Type-check + production build (tsc -b && vite build)
npm run lint           # ESLint
npm test               # Vitest — run all unit tests
npm run test:watch     # Vitest in watch mode
```

The legacy Python LangGraph agent (`apps/agent`, `npm run dev:agent` / `dev:copilot`) is no longer wired to the frontend; the sidebar uses the BFF's TypeScript agent.

## Tech Stack

### Frontend
- React 19, TypeScript 5.9, Vite 8
- @xyflow/react 12 for the canvas (nodes, edges, selection, viewport)
- Zustand 5 for state (flowStore, chatStore, settingsStore, workspaceStore)
- Recharts 3 for generative UI charts
- Tailwind CSS 4 for styling
- Vitest for testing

### Backend
- Hono server (BFF) — LLM proxy (`/api/llm`) + sidebar agent (`/api/agent`, Vercel AI SDK), deployable on Vercel (`vercel.json`)

## Project Structure

```
src/                             # Frontend React app
├── components/
│   ├── canvas/                  # Canvas, CanvasControls, MergeSelectionPopup
│   ├── copilot/                 # Sidebar agent UI
│   │   ├── CustomCopilotChat    # The sidebar (uses hooks/useAgent)
│   │   ├── AgentChatMessage / AgentToolCard  # Messages with tool calls in order
│   │   ├── canvasAgentState     # Serializes canvas state for the agent
│   │   ├── canvasHandlers       # Tool implementations (create/branch/merge/delete/update)
│   │   └── BranchProposalCard, MergePlanCard, NodePreviewCard, ChartRenderer  # Generative UI cards
│   ├── nodes/                   # ChatNode, ChatMessage, ChatInput, SelectionPopup
│   ├── edges/                   # TopicEdge (custom edge renderer)
│   └── ui/                      # SettingsPanel, HelpGuide, WorkspaceSelector, WelcomePopup
├── hooks/
│   ├── useChatNode              # Chat logic (used during branching/merging)
│   ├── useNodeCopilotChat       # Copilot-aware chat with agent context sync
│   ├── useAgent                 # Sidebar agent turns (runs the tool loop)
│   ├── usePersistence           # localStorage auto-save
│   ├── useAutoScroll            # Scroll-to-bottom on new messages
│   └── useTextSelection         # Text selection for branching
├── stores/                      # flowStore, chatStore, settingsStore, workspaceStore
├── services/
│   ├── llm.ts                   # Streaming orchestrator
│   ├── agent/                   # Sidebar agent: tools.ts (shared tool schemas), agentLoop, client (SSE), executeTool, types (wire protocol)
│   └── providers/               # LLM providers: mock, openai, anthropic, gemini, deepseek, qwen, fireworks, custom; models.ts = model catalog + per-model params
├── types/                       # chat.ts, flow.ts, workspace.ts
└── utils/                       # systemPrompts.ts, nodeLayout.ts, image.ts

apps/
├── agent/                       # Legacy LangGraph Python agent (not wired to the frontend)
├── bff/                         # Backend-for-Frontend
│   └── src/
│       ├── server.ts            # Hono: /api/llm proxy + /api/agent
│       ├── providers.ts         # The one provider table (URLs, env keys, agent SDK) for both routes
│       ├── agent.ts             # /api/agent: one streamText step, client-side tools, SSE events
│       └── agentPrompt.ts       # Agent system prompt + canvas state
└── mcp/                         # MCP server (stub, not yet implemented)
```

## Architecture

### Client-Server Overview

```
Browser (React)  ──►  BFF (Hono :4000)  ──►  LLM APIs (Anthropic/OpenAI/Gemini/DeepSeek/Qwen/Fireworks/custom)
   canvas chats  ── /api/llm   (raw proxy)
   sidebar agent ── /api/agent (Vercel AI SDK, one model step per request)
```

- **Frontend** — React canvas + sidebar agent. The 12 agent tools run in the browser against the Zustand stores.
- **BFF** — Hono server: proxies canvas chat requests and runs the sidebar agent's model calls, with the Settings API key or the server env key.

### State Management — 4 Zustand stores

- **flowStore** — nodes, edges, graph mutations (addChatNode, removeNode, addEdge, toggleCollapseSmart)
- **chatStore** — messages per node, streaming state, activeNodeContext (tracks which node the user is chatting in)
- **settingsStore** — LLM config, UI preferences (persisted to localStorage; API keys now in BFF)
- **workspaceStore** — multi-workspace management

### Agent System (BFF `/api/agent` + browser-side tools)

The agent operates the canvas through 12 tools defined once in `services/agent/tools.ts` (zod schemas shared by BFF and browser):
- **Canvas mutations:** createChatNode, createBranchFromNode, mergeChatNodes, deleteChatNode, updateChatNode, focusChatNode
- **Messages:** appendNodeMessage
- **Insights:** highlightWorkspaceFinding
- **Generative UI:** renderNodePreview, renderMergePlan, renderBranchProposal, renderChart

Loop (`services/agent/agentLoop.ts`, driven by `hooks/useAgent`): the browser POSTs `{ messages, canvasState, llmConfig }` to `/api/agent` with the Settings key in `x-api-key`; the BFF runs one `streamText` step (tools have no `execute`) and streams SSE `data:` events (`text_delta`, `tool_call`, `step_finish` with the step's messages, `error`); the browser runs the tool calls via `executeTool.ts` → `canvasHandlers`, appends tool results and repeats until the model stops calling tools (max 12 steps). The full message history, including reasoning parts, round-trips through the browser, so reasoning models keep working across tool calls. Canvas state (`canvasAgentState.ts`) is rebuilt for every step and goes in the system prompt (`apps/bff/src/agentPrompt.ts`).

Provider parity by construction: the agent uses the provider, model, endpoint and Qwen region from Settings and the same provider table as `/api/llm` (`apps/bff/src/providers.ts`). Anthropic, OpenAI (Responses API) and Gemini use their native AI SDK clients; DeepSeek, Qwen, Fireworks and Custom use `@ai-sdk/openai-compatible`. `temperature` follows `supportsTemperature` from `models.ts`. Mock → a message asking to pick a real provider; a missing key → an error naming the env var.

### LLM Provider System (Frontend)

Every provider implements `LLMProvider` interface (`services/providers/types.ts`):
- `id`, `name`, `streamChat(messages, config, callbacks, signal)`
- Registered in `services/providers/registry.ts`
- Providers use raw `fetch` with SSE streaming — no SDKs
- `services/providers/models.ts` holds default models and which request params each model accepts (no `temperature` for Claude or OpenAI reasoning models; low effort for utility calls like title generation)
- Real LLM requests are proxied through the BFF (key from Settings in `x-api-key`, else the BFF env key, e.g. from `apps/bff/.env`)

### Key Patterns

- Branching: select text in a conversation, creates child node with parent context; or use the branch button below an assistant reply to branch from that message (`utils/branching.ts`)
- Merging: Shift+drag to select 2+ nodes, creates merge node synthesizing all parent contexts
- System prompts built in `utils/systemPrompts.ts` (root, branch, merge)
- User system prompts (global in Settings, optional per workspace) are appended after the internal one in `services/llm.ts` `streamChat` — chat replies only, not utility calls like `generateTitle`
- Node positioning calculated in `utils/nodeLayout.ts`
- Global search (Ctrl/Cmd+F): `components/canvas/CanvasSearch` + `hooks/useCanvasSearch`, pure logic in `utils/canvasSearch.ts`
- Jump to a node: `utils/focusNode.ts` (`focusNode` pans, `focusAndHighlightNode` pans + highlights). Highlights live in the transient `stores/nodeHighlightStore` (never persisted) and are applied render-only via `hooks/useHighlightedNodes`
- Color tags and labels on nodes — palette picker with 8 colors and custom text
- All workspace data persisted to localStorage with debounced auto-save

## Code Style

- Functional components only, no class components
- Explicit TypeScript types for function params and return values
- `interface` over `type` for object shapes
- One component per file, named after the component
- Hooks in `hooks/`, stores in `stores/`, types in `types/`, utilities in `utils/`
- Tailwind classes using `surface-*`, `neutral-*`, `accent-*` color tokens
- Keep components under ~200 lines — split when they grow

## Testing

- Vitest with `globals: true`, `environment: 'node'`
- Test files in `__tests__/` directories next to the module: `<module>.test.ts`
- Reset Zustand store state in `beforeEach` to avoid test interference
- Focus on behavior (inputs/outputs), not implementation details
- All stores, utils, and services should have unit tests
- Bug fixes should include a regression test

## Adding a New LLM Provider (Frontend)

4 files, zero changes to branching/merging/streaming logic:

1. `src/services/providers/yourprovider.ts` — implement `LLMProvider`
2. `src/services/providers/registry.ts` — register it
3. `src/components/ui/SettingsPanel.tsx` — add config UI section
4. `src/stores/settingsStore.ts` — add default endpoint/model

Also add the provider to `providerConfig` in `apps/bff/src/providers.ts` (URL, env key, `agentSdk`): that one entry makes it work for both canvas chats and the sidebar agent.

## Git Conventions

- Branch naming: `feature/short-description`, `fix/issue-short-description`, `docs/what-changed`
- Concise commit messages focused on "why" not "what"
- PRs must pass: `npm run build`, `npm run lint`, `npm test`

## Releasing

Tag-based release flow — CI handles everything:

```bash
npm version patch   # or minor / major — bumps package.json + creates git tag
git push origin main --tags   # triggers release workflow → npm publish + GitHub Release
```

**First publish (manual, one-time):**

```bash
npm run build
npm login
npm publish --access public
```

**Then configure Trusted Publishing:** go to `https://www.npmjs.com/package/caudalflow/access` → Trusted Publishers → GitHub Actions → set org: `caudal-labs`, repo: `caudalflow`, workflow: `release.yml`.

All subsequent releases use OIDC — no tokens, no secrets. The release workflow runs lint + test + build before publishing with `--provenance` (links the package to the exact commit and Actions run).

### Agent (PyPI)

Agent has its own version in `apps/agent/pyproject.toml`. Tag with `agent-v*` to trigger PyPI publishing via OIDC trusted publishing.

## Environment Variables

### BFF (`apps/bff/.env`, optional — see `apps/bff/.env.example`; the legacy `apps/agent/.env` is still read if present)

All optional: keys can be set in Settings instead. The canvas chats and the sidebar agent read the same ones.

- `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, `DASHSCOPE_API_KEY`, `FIREWORKS_API_KEY` — fallbacks when no key is set in Settings
- `DASHSCOPE_BASE_URL` — full Qwen chat completions URL, overrides the Beijing/Singapore endpoint picked by the Settings region (e.g. a workspace-specific Model Studio domain)
- `AGENT_CUSTOM_BASE_URL` / `AGENT_CUSTOM_API_KEY` — pin the Custom provider's endpoint/key for the agent; when set, the endpoint from Settings is ignored. `AGENT_CUSTOM_API_KEY` is only used with `AGENT_CUSTOM_BASE_URL` (never sent to an endpoint from Settings). On Vercel (`VERCEL` set) the agent refuses endpoints from Settings unless one is pinned
- `AGENT_MAX_OUTPUT_TOKENS` — agent output limit per step, default 16000 (not sent for Custom)
- `PORT` — default 4000
- `FRONTEND_ORIGIN` — CORS origin, default `http://localhost:5173`

### Frontend dev server

- `BFF_URL` — where Vite proxies `/api/llm` and `/api/agent`, default `http://localhost:4000`
