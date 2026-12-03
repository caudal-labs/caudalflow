<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Vercel%20AI%20SDK-4-000000?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
</p>

<p align="center">
  <b>English</b> | <a href="./README_CN.md">中文</a>
</p>

<h1 align="center">CaudalFlow</h1>

<p align="center">
  <strong>Every idea deserves a side quest. Branch, compare, merge — with an AI copilot that operates the canvas.</strong>
</p>

<p align="center">
  CaudalFlow is a visual canvas for AI conversations that lets you branch, explore, and merge ideas like a mind map — powered by LLMs. An optional AI copilot can create nodes, propose branches, plan merges, and render charts directly in the conversation.
</p>

<p align="center">
  <a href="docs/media/caudalflow-demo.mp4"><img src="docs/media/caudalflow-demo.gif" width="800" alt="CaudalFlow demo: branch, explore in parallel, merge"></a>
  <br>
  <a href="docs/media/caudalflow-demo.mp4"><strong>▶ Watch the full demo (1:35)</strong></a>
</p>

---

## The Problem

Linear chat interfaces force you into a single thread. You ask a question, get an answer, and when you want to explore a tangent, you lose your original train of thought. Going back means scrolling through walls of text. Comparing two approaches means copy-pasting between tabs.

**Conversations aren't linear. Your tools shouldn't be either.**

## The Solution

CaudalFlow gives you an infinite canvas where every conversation is a node. Select a piece of text, branch into a deeper exploration. See something interesting in two different threads? Select them both and merge — the AI synthesizes context from all parents into a new insight.

It's how research actually works: diverge, explore, converge.

---

## Features

### AI Copilot

An assistant sidebar that doesn't just talk about your canvas — it operates it. The copilot can create nodes, branch conversations, merge threads, highlight findings, and delete nodes on your behalf. It sees the full canvas state on every step and reasons about your workspace before acting.

The copilot runs on **the same provider, model and API key you picked in Settings** — Anthropic, OpenAI, Gemini, DeepSeek, Qwen, Fireworks or any OpenAI-compatible server. It needs the BFF (`npm run dev:bff`).

The copilot exposes 12 tools to the agent: `createChatNode`, `createBranchFromNode`, `mergeChatNodes`, `appendNodeMessage`, `deleteChatNode`, `updateChatNode`, `focusChatNode`, `highlightWorkspaceFinding`, and four generative UI renders.

### Generative UI

The copilot renders rich, interactive cards inline in the chat:

- **Branch proposals** — the agent explains why a branch would be useful, with suggested topics
- **Merge plans** — a preview of which nodes will be merged and the rationale, before the merge happens
- **Node previews** — a summary card for any node, with a button to focus the viewport on it
- **Charts** — pie, bar, and line charts rendered with Recharts, driven by the agent's analysis

### Infinite Conversation Canvas

Create chat nodes anywhere on an infinite, pannable, zoomable canvas. Each node is a full AI conversation with streaming responses, markdown rendering, and syntax highlighting.

### Branch from Any Text

Select any text in a conversation and branch into a new exploration. The child node inherits the parent's full context — the AI knows what was discussed and builds on it.

### Multi-Node Merge

Hold **Shift + drag** to select multiple nodes, then merge them with a single action. Tell the AI to *"compare these concepts"*, *"find connections"*, or *"summarize together"* — it receives the full context from every selected conversation and synthesizes a unified response.

### Multiple LLM Providers

Plug in your preferred AI backend:

| Provider | Models | Status |
|----------|--------|--------|
| **Anthropic** | Claude Opus 5.5 (default), Sonnet 5.5, Haiku 5.5, Fable 5.2 | Supported |
| **OpenAI** | GPT-6.2 Sol (default), GPT-6.2 Astra, GPT-6.1 Terra, GPT-6 Luna | Supported |
| **Google Gemini** | Gemini 4 Hydrogen (default), Gemini 4 Neon, Gemini 4 Carbon, Gemini 3.8 Flash | Supported |
| **DeepSeek** | DeepSeek V4.1 Flash (default), DeepSeek V4 Pro | Supported |
| **Qwen (Alibaba Cloud)** | Qwen3.7 Plus (default), Qwen4 Max, Qwen3.8 Flash | Supported |
| **Fireworks AI** | Open models: DeepSeek V4.1 Flash (default), DeepSeek V4 Pro, Kimi K3.1 Pro, Kimi K3, Qwen4 Max, GLM-5.3 | Supported |
| **Custom** | Any OpenAI-compatible server (Ollama, LM Studio, OpenRouter, vLLM…) | Supported |
| **Mock** | Simulated responses | Built-in (for development) |

Every provider except Mock also powers the copilot sidebar.

**DeepSeek and Qwen work from mainland China.** For Qwen, choose the region in Settings — China (Beijing) or International (Singapore) — to match where your Alibaba Cloud Model Studio API key was created; keys only work in their own region. To use a workspace-specific Model Studio endpoint, set `DASHSCOPE_BASE_URL` on the BFF.

Adding a new provider is four files and zero changes to the rest of the app — see the [Contributing Guide](CONTRIBUTING.md).

### Workspaces

Organize your explorations into separate workspaces. Each workspace persists its full state — nodes, edges, conversations, positions — to localStorage. Export and import workspaces as JSON, or export as Markdown for sharing and documentation.

### Theme System

Switch between light, dark, and system themes. The theme is applied consistently across all components using CSS variables. Theme preference is saved to localStorage.

- **Dark theme** — deep dark background with high contrast
- **Light theme** — clean white background for bright environments
- **System** — automatically follows your OS theme setting

### Internationalization (i18n)

Full support for English and Chinese languages. All UI text, tooltips, and messages are internationalized. Language preference is saved to localStorage.

### Node Interactions

| Action | How |
|--------|-----|
| New node | Double-click canvas or `+` button |
| Pan canvas | Hold **Space** + drag |
| Select node | Click on node |
| Multi-select nodes | **Shift** + drag |
| Branch from text | Select text, click **Branch** button |
| Delete node | Press **Delete**/**X** key or click **X** button (with confirmation) |
| Collapse node | Click collapse button in header |
| Maximize node | Click maximize in header |
| Connect nodes | Drag from node handle to another node |
| Create connected node | Drag from node handle to empty area |

### Tooltips

All toolbar buttons have descriptive tooltips that appear on hover, helping you understand each function.

---

## Quick Start

### Option 1: Vercel (Recommended)

1. Fork the repository
2. Import to Vercel
3. Deploy

### Option 2: Local Development

```bash
git clone https://github.com/caudal-labs/caudalflow.git
cd caudalflow
npm install
```

Start development server:

```bash
npm run dev
```

Open **http://localhost:5173** — the app is ready.

### Option 3: Full Stack (with BFF)

```bash
npm run dev:ui          # Frontend only
npm run dev:bff         # BFF server (port 4000)
```

Configure API key in Settings panel — no environment variables needed! Optionally, the BFF can hold the keys instead (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, `DASHSCOPE_API_KEY`, `FIREWORKS_API_KEY` in the BFF environment, e.g. `apps/agent/.env` with `npm run dev:bff`). The copilot sidebar uses the same key: the one from Settings, else the BFF's.

> **Your keys stay on your machine.** API keys are stored in browser localStorage and sent directly to the provider.

---

## How It Works

### The Canvas

Built on [@xyflow/react](https://reactflow.dev/), every conversation is a draggable, resizable node on an infinite canvas. Edges connect parent and child nodes, labeled with the branching context.

### Branching

When you select text in a conversation and click **Branch**, CaudalFlow:

1. Creates a new child node to the right of the parent
2. Connects them with a labeled edge
3. Builds a system prompt that includes the parent's conversation summary
4. Auto-sends your prompt and streams the AI's response

The child node "knows" what the parent discussed — follow-up messages continue with that context.

### Merging

When you Shift-drag to select 2+ nodes and submit an action:

1. A new merge node is created, positioned to the right of all parents
2. Edges connect every parent to the merge node
3. The system prompt includes a **full Q&A digest** from each parent conversation
4. The AI synthesizes across all contexts based on your action

This is the killer feature — it lets you run parallel research threads and then converge them into a single, informed analysis.

### AI Copilot

The copilot sidebar talks to a TypeScript agent in the Hono BFF (`/api/agent`, Vercel AI SDK), so it deploys anywhere the BFF does:

1. **One step per request** — the browser sends the conversation, a fresh canvas snapshot and the Settings provider/model; the BFF streams back text and tool calls from that provider
2. **Tool calls run in the browser** — the canvas tools (`createChatNode`, `mergeChatNodes`, etc.) have no server-side code; the browser validates the arguments, mutates the Zustand stores and sends the results back, and the loop repeats until the model is done (max 12 steps)
3. **Generative UI** — four render tools show React components (branch proposals, merge plans, node previews, charts) inline in the copilot chat

The agent sees: active workspace, all nodes and edges, conversations (with message limits to fit context windows), selected nodes, merge context, and current LLM config.

### State Management

Four Zustand stores keep things clean:

| Store | Responsibility |
|-------|---------------|
| `flowStore` | Nodes, edges, graph mutations |
| `chatStore` | Messages per node, streaming state |
| `settingsStore` | LLM config, UI preferences, theme, language |
| `workspaceStore` | Multi-workspace management |

Everything persists to localStorage with debounced auto-save.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                     Frontend                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │ ChatNode │──│ ChatNode │──│ ChatNode │           │
│  │ (parent) │  │ (branch) │  │ (merge)  │           │
│  └──────────┘  └──────────┘  └──────────┘           │
│                                                      │
│  ┌───────────┐ ┌───────────┐ ┌───────────┐          │
│  │ flowStore │ │ chatStore │ │ settings  │          │
│  └─────┬─────┘ └─────┬─────┘ └─────┬─────┘          │
│        └──────────────┼─────────────┘                │
│                       ▼                              │
│         ┌──────────────────────┐                     │
│         │  Copilot sidebar     │ ← 12 tools run here │
│         │  (useAgent loop)     │ ← generative UI     │
│         └──────────┬───────────┘                     │
│                    │                                 │
│  ┌─────────────────┼──────────────────┐              │
│  │     LLM Service Layer (direct)     │              │
│  │  ┌──────────┬──────────┬────────┐  │              │
│  │  │Anthropic │  OpenAI  │  Mock  │  │              │
│  │  └──────────┴──────────┴────────┘  │              │
│  └────────────────────────────────────┘              │
└──────────────────────┬───────────────────────────────┘
                       │ /api/llm, /api/agent
                       ▼
            ┌─────────────────────┐
            │    BFF (Hono)       │
            │  LLM proxy + agent  │
            │  (one provider      │
            │   table for both)   │
            └──────────┬──────────┘
                       │
                       ▼
     Anthropic · OpenAI · Gemini · DeepSeek · Qwen
              Fireworks · OpenAI-compatible
```

The canvas works with the mock provider without any backend. Real providers go through the BFF, which also powers the copilot sidebar.

### Provider System

Every LLM provider implements a single interface:

```typescript
interface LLMProvider {
  id: string;
  name: string;
  streamChat(messages, config, callbacks, signal): void;
}
```

Providers are registered at startup and selected at runtime. The rest of the app is completely provider-agnostic — branching, merging, context building, and streaming all work identically regardless of which AI is behind it.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript 5.9 |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 |
| Canvas | @xyflow/react 12 |
| State | Zustand 5 |
| AI | Vercel AI SDK |
| LLM Providers | Anthropic, OpenAI, Custom (OpenAI Compatible) |
| i18n | react-i18next |
| Charts | Recharts 3 |
| BFF | Hono 4 |
| Markdown | react-markdown + remark-gfm |
| Code Highlighting | react-syntax-highlighter (Prism) |
| Icons | Lucide React |
| IDs | nanoid |

Runs in the browser — or with the full copilot stack.

---

## Development

```bash
# Canvas only
npm run dev            # Dev server with HMR
npm run build          # Type-check + production build
npm run lint           # ESLint
npm test               # Run unit tests
npm run test:watch     # Tests in watch mode
npm run preview        # Preview production build

# With real providers and the copilot sidebar
npm run dev:ui         # Frontend only (alias for dev)
npm run dev:bff        # BFF server (Hono, port 4000): LLM proxy + copilot agent
```

### Project Structure

```
src/
├── components/
│   ├── canvas/        # Canvas, CanvasControls, MergeSelectionPopup
│   ├── copilot/       # CustomCopilotChat (sidebar), tool cards,
│   │                  # canvasHandlers, canvasAgentState
│   ├── nodes/         # ChatNode, ChatMessage, ChatInput, SelectionPopup
│   ├── edges/         # TopicEdge (custom edge renderer)
│   └── ui/            # SettingsPanel, HelpGuide, WorkspaceSelector
├── hooks/             # useChatNode (core chat logic), usePersistence
├── i18n/              # Internationalization (en.json, zh.json)
├── stores/            # flowStore, chatStore, settingsStore, workspaceStore
├── services/
│   ├── llm.ts         # Streaming orchestrator
│   ├── agent/         # Copilot: tool schemas, agent loop, SSE client
│   └── providers/     # LLM providers: mock, openai, anthropic, gemini, deepseek, qwen, fireworks, custom
├── types/             # chat.ts, flow.ts, workspace.ts
└── utils/             # systemPrompts.ts, nodeLayout.ts

apps/
├── agent/             # Legacy Python LangGraph agent (not used by the app)
├── bff/               # Hono BFF — LLM proxy + copilot agent (/api/agent)
└── mcp/               # Reserved for MCP integration
```

### Adding a Provider

See the [step-by-step guide in CONTRIBUTING.md](CONTRIBUTING.md#adding-a-new-llm-provider). It's four files:

1. Provider implementation (`services/providers/yourprovider.ts`)
2. Register it (`services/providers/registry.ts`)
3. Settings UI section (`components/ui/SettingsPanel.tsx`)
4. Default config (`stores/settingsStore.ts`)

---

## Changelog

### Unreleased

- **Chinese models** — DeepSeek (V4.1 Flash, V4 Pro) and Qwen on Alibaba Cloud Model Studio (Qwen3.7 Plus, Qwen4 Max, Qwen3.8 Flash), with a Beijing / Singapore region setting
- **Fireworks AI** — open models (DeepSeek, Kimi, Qwen, GLM) through one Fireworks API key
- **Gemini for canvas chats** — Gemini 4 Hydrogen, Neon, Carbon and Gemini 3.8 Flash
- **Updated models** — defaults are now Claude Opus 5.5, GPT-6.2 Sol and Gemini 4 Hydrogen, with model suggestions in Settings
- **System prompts** — a global prompt in Settings plus an optional prompt per workspace
- **Message actions** — buttons below each reply, including "Branch from this message"
- **Version display** — app version in Settings, with a notice when an update is available
- **Fixes** — Claude chats on current models, auto-titles on reasoning models and in Chinese, the GitHub link, and all npm security advisories

### v2.1.0 (Latest)

- **Theme System** — Light, dark, and system theme support with CSS variables
- **Internationalization** — Full English and Chinese language support
- **Custom Chat Panel** — Replaced CopilotKit sidebar with custom dark-themed chat component
- **Improved Interactions** — Space key to pan, Delete/X key to delete (with confirmation)
- **Node Collapse** — Collapsed nodes show as small cards, expand on click
- **Connect to Create** — Drag from node handle to empty area to create connected node
- **Tooltips** — All toolbar buttons have descriptive hover tooltips
- **Markdown Export** — Export workspaces or selected nodes as Markdown for sharing and documentation
- **GitHub Link** — Quick link to the repository from the top navigation bar
- **Lint & Test Fixes** — Resolved 27 lint errors, added missing i18n dependencies, fixed broken test suite

### v2.0.0

- Major rewrite with CopilotKit integration
- LangGraph agent support
- Generative UI (branch proposals, merge plans, charts)
- Multi-workspace support

---

## Deployment

### Vercel (Recommended)

1. Fork the repository
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your fork
4. Deploy

No environment variables needed — API keys are configured in the app settings.

### Other Platforms

The app can be deployed to any Node.js platform:

- Railway
- Fly.io
- Render
- AWS Lambda
- Cloudflare Workers

---

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for:

- Development setup
- Project structure walkthrough
- Architecture decisions
- Code style guide
- PR process

## License

[MIT](LICENSE) — use it, fork it, build on it.

---

<p align="center">
  Built by <a href="https://github.com/caudal-labs">Caudal Labs</a> | Forked by <a href="https://github.com/yancongya">yancongya</a>
</p>
