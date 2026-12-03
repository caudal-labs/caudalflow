<p align="center">
  <a href="https://github.com/caudal-labs/caudalflow/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/caudal-labs/caudalflow/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/caudalflow"><img src="https://img.shields.io/npm/v/caudalflow?style=flat-square&color=cb3837" alt="npm" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/Vercel%20AI%20SDK-6-000000?style=flat-square" alt="Vercel AI SDK 6" />
  <img src="https://img.shields.io/badge/Node.js-20.12+-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 20.12+" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <b>English</b> | <a href="./README_CN.md">中文</a>
</p>

<h1 align="center">CaudalFlow</h1>

<p align="center">
  <strong>Every idea deserves a side quest. Branch, compare, merge — with an AI copilot that operates the canvas.</strong>
</p>

<p align="center">
  CaudalFlow is a visual canvas for AI conversations. Branch from any sentence, explore ideas in parallel, and merge the threads back into one answer — with Claude, GPT, Gemini, DeepSeek, Qwen, open models on Fireworks, or your own local model.
</p>

<p align="center">
  <a href="docs/media/caudalflow-demo.mp4"><img src="docs/media/caudalflow-demo.gif" width="800" alt="CaudalFlow demo: branch, explore in parallel, merge"></a>
  <br>
  <a href="docs/media/caudalflow-demo.mp4"><strong>▶ Watch the full demo (1:35)</strong></a>
</p>

---

## Why

Linear chat forces you into a single thread. Chase a tangent and you lose your train of thought; compare two approaches and you're copy-pasting between tabs.

CaudalFlow gives you an infinite canvas where every conversation is a node. Select a sentence to branch into a deeper exploration. Select two threads and merge them — the AI synthesizes the context of every parent into a new answer. It's how research actually works: **diverge, explore, converge.**

---

## Features

### Branch from anything

Select any text in a reply and click **Branch**, or use the branch button under a reply to branch from the whole message. The new node inherits the parent's context, so the AI knows what was discussed and builds on it.

### Merge threads

Select two or more nodes and tell the AI what to do with them — *"compare these"*, *"find the connections"*, *"give me a verdict"*. It receives the full conversation of every selected node and writes one synthesized answer.

### An AI copilot that operates the canvas

The assistant sidebar doesn't just talk about your canvas — it builds it. Ask it to *"map why the Western Roman Empire fell: branch into economy, military and climate, then merge a verdict"* and it creates the nodes, branches and merge for you. It sees the full canvas on every step and can create, branch, merge, update, focus and delete nodes, highlight findings, and render cards inline: branch proposals, merge plans, node previews and charts.

The copilot uses **the same provider, model and API key as your chats** — every provider below except Mock.

### Find and revisit

- **Search everything** — <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>F</kbd> searches every message and title on the canvas, highlights the matches and jumps between them
- **Bookmarks** — select a passage and bookmark it; the bookmarks panel takes you back to its node in one click
- **Workspaces** — separate canvases for separate projects, saved in your browser, with JSON import/export and Markdown export

### Keep it tidy

- **Auto-arrange** lays the tree out for you
- **Snap to grid** and **alignment guides** while dragging
- **Color tags and labels** on nodes; collapse, minimize or maximize any node

### Make it yours

- **System prompts** — a global one in Settings, plus an optional one per workspace
- **Light, dark and system** themes
- **English and Chinese** interface

---

## LLM providers

| Provider | Models | Notes |
|----------|--------|-------|
| **Anthropic** | Claude Opus 5.5 (default), Sonnet 5.5, Haiku 5.5, Fable 5.2 | |
| **OpenAI** | GPT-6.2 Sol (default), GPT-6.2 Astra, GPT-6.1 Terra, GPT-6 Luna | |
| **Google Gemini** | Gemini 4 Hydrogen (default), Gemini 4 Neon, Gemini 4 Carbon, Gemini 3.8 Flash | |
| **DeepSeek** | DeepSeek V4.1 Flash (default), DeepSeek V4 Pro | Works from mainland China |
| **Qwen (Alibaba Cloud)** | Qwen3.7 Plus (default), Qwen4 Max, Qwen3.8 Flash | Works from mainland China; Beijing / Singapore region |
| **Fireworks AI** | DeepSeek V4.1 Flash (default), DeepSeek V4 Pro, Kimi K3.1 Pro, Kimi K3, Qwen4 Max, GLM-5.3 | Open models, one API key |
| **Custom** | Any OpenAI-compatible server — Ollama, LM Studio, vLLM, OpenRouter… | Bring your own endpoint |
| **Mock** | Simulated replies | Try the app without a key |

The model field in Settings is free text, so any model your provider offers works; the list above is what Settings suggests.

**Qwen keys are regional:** pick China (Beijing) or International (Singapore) in Settings to match where your Alibaba Cloud Model Studio key was created. For a workspace-specific Model Studio endpoint, set `DASHSCOPE_BASE_URL` on the BFF.

---

## Quick start

Requires **Node.js 20.12+**.

```bash
git clone https://github.com/caudal-labs/caudalflow.git
cd caudalflow
npm install
```

**Try it without a key** (Mock provider only):

```bash
npm run dev            # http://localhost:5173
```

**Use real models and the copilot** — run the BFF next to the frontend, in two terminals:

```bash
npm run dev:bff        # BFF on http://localhost:4000
npm run dev:ui         # Frontend on http://localhost:5173
```

Then open **Settings**, pick a provider and paste your API key. That's all — no config files needed.

Prefer keeping keys on the server? Copy `apps/bff/.env.example` to `apps/bff/.env` and fill in the keys you use (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `DEEPSEEK_API_KEY`, `DASHSCOPE_API_KEY`, `FIREWORKS_API_KEY`). A key set in Settings wins over the server's.

> **Where your keys go:** a key you enter in Settings is stored in your browser (localStorage) and sent with each request to the BFF, which forwards it to the provider. The BFF doesn't store it.

### Deploy to Vercel

1. Fork the repository
2. Import the fork at [vercel.com/new](https://vercel.com/new)
3. Deploy — `vercel.json` serves the frontend and runs the BFF as a function under `/api`

No environment variables are required: visitors enter their own key in Settings.

> **Careful with server keys on a public deployment.** If you set provider keys in Vercel's environment, anyone who can open your deployment can use them. Only do that behind authentication or for trusted users. On Vercel the copilot also refuses Custom endpoints typed in Settings unless you pin one with `AGENT_CUSTOM_BASE_URL`.

---

## Using the canvas

| Action | How |
|--------|-----|
| New node | Double-click the canvas, or the **+** button |
| Pan | Hold <kbd>Space</kbd> and drag |
| Zoom | Scroll, or the zoom buttons |
| Select several nodes | Drag a rectangle on empty canvas, or <kbd>Shift</kbd>+drag |
| Branch from text | Select text in a reply → **Branch** |
| Branch from a whole reply | Branch button under the reply |
| Merge | Select 2+ nodes → type what to do in the popup |
| Search | <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>F</kbd>, then <kbd>Enter</kbd> / <kbd>Shift</kbd>+<kbd>Enter</kbd> |
| Bookmark | Select text in a reply → **Bookmark** |
| Delete a node | Select it and press <kbd>Delete</kbd> or <kbd>X</kbd>, or its **×** button |
| Connect nodes | Drag from a node's handle to another node |
| New connected node | Drag from a node's handle to empty canvas |
| Close a popup | <kbd>Esc</kbd> |

---

## How it works

```
Browser (React)
 ├─ Canvas: chat nodes, branching, merging   ──  /api/llm   ──┐
 └─ Copilot sidebar (tools run in the browser) ─  /api/agent ──┤
                                                               ▼
                                              BFF (Hono · Vercel AI SDK)
                                              one provider table for both
                                                               │
             Anthropic · OpenAI · Gemini · DeepSeek · Qwen · Fireworks · OpenAI-compatible
```

- **Canvas** — built on [@xyflow/react](https://reactflow.dev/). Every conversation is a node; edges carry the branch or merge context. State lives in Zustand stores (`flowStore`, `chatStore`, `settingsStore`, `workspaceStore`, …) and auto-saves to localStorage.
- **Branching** — the child node gets a system prompt with the parent's conversation, so follow-ups keep that context.
- **Merging** — the merge node's system prompt carries a Q&A digest of every parent, and the AI answers your action across all of them.
- **Copilot** — each step, the browser sends the conversation, a fresh canvas snapshot and your provider settings to `/api/agent`; the BFF streams back text and tool calls; the browser runs the tool calls against the canvas and loops until the model is done (up to 12 steps).
- **Providers** — the frontend talks to every provider through one small `LLMProvider` interface, and the BFF keeps a single provider table (`apps/bff/src/providers.ts`) for chats and the copilot, so both always support the same providers.

---

## Development

```bash
npm run dev            # Frontend with HMR (Mock provider works without the BFF)
npm run dev:bff        # BFF: LLM proxy + copilot agent (port 4000)
npm run build          # Type-check + production build
npm run lint           # ESLint
npm test               # Unit tests (Vitest)
npm run preview        # Preview the production build
```

### Project structure

```
src/
├── components/
│   ├── canvas/        # Canvas, controls, search, merge popup, alignment guides
│   ├── copilot/       # Copilot sidebar, tool cards, canvas handlers
│   ├── nodes/         # ChatNode, messages, input, selection popup
│   ├── edges/         # TopicEdge
│   └── ui/            # Settings, bookmarks panel, help, workspaces
├── hooks/             # Chat, agent loop, search, persistence, selection
├── i18n/              # en.json, zh.json
├── stores/            # flow, chat, settings, workspace, bookmarks, highlights
├── services/
│   ├── llm.ts         # Streaming orchestrator
│   ├── agent/         # Copilot: tool schemas, agent loop, SSE client
│   └── providers/     # Provider implementations + model catalog (models.ts)
├── types/
└── utils/             # Prompts, layout, search, alignment, branching

apps/
├── bff/               # Hono BFF: /api/llm proxy + /api/agent copilot
├── agent/             # Legacy Python LangGraph agent (not used by the app)
└── mcp/               # Reserved for MCP integration
```

### Adding a provider

Implement the provider in `src/services/providers/`, register it, add its defaults and Settings entry, and add one entry to `apps/bff/src/providers.ts` — that entry makes it work for both chats and the copilot. See [CONTRIBUTING.md](CONTRIBUTING.md#adding-a-new-llm-provider) for the step-by-step guide.

---

## What's new

The next release adds DeepSeek, Qwen, Fireworks AI and Gemini; a copilot that works with every provider; search, bookmarks, snap-to-grid and alignment guides; system prompts; message actions; and the latest Claude, GPT and Gemini models. See the [CHANGELOG](CHANGELOG.md) for the full history.

## Contributing

Contributions are welcome — bug reports, ideas and pull requests. Start with [CONTRIBUTING.md](CONTRIBUTING.md) for setup, code style and the PR process, and look for issues labeled `good first issue`.

## License

[MIT](LICENSE) — use it, fork it, build on it.

---

<p align="center">
  Built by <a href="https://github.com/caudal-labs">Caudal Labs</a> and <a href="https://github.com/caudal-labs/caudalflow/graphs/contributors">contributors</a>
</p>
