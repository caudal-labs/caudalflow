# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Removed

- The unused Python LangGraph agent (`apps/agent`, published as `caudalflow-agent` on PyPI), its npm scripts (`dev:agent*`, `install:agent*`), CI jobs and PyPI release job. The copilot runs in the BFF since 2.1.0. `npm run dev:copilot` now starts the frontend and the BFF together

## [2.1.0] - 2026-12-03

### Added

- **Global search** (#6) — Ctrl/Cmd+F searches every message and node title, highlights matching nodes and steps through them with Enter / Shift+Enter
- **Bookmarks** (#14) — bookmark a selected passage and jump back to its node from the bookmarks panel; bookmarks belong to their workspace and are included in workspace export
- **Snap to grid and alignment guides** (#21) — optional 20 px grid snap, and dashed guides with a light snap when a dragged node lines up with another
- New demo video and GIF in the README, showing the current features
- `apps/bff/.env.example` listing every optional BFF variable
- **Sidebar agent supports every chat provider** — Anthropic, OpenAI, Gemini, DeepSeek, Qwen (with region), Fireworks and Custom (OpenAI-compatible); it uses the provider, model and API key from Settings (or the BFF's env key, like canvas chats). The BFF's `/api/llm` and `/api/agent` share one provider table
- Sidebar agent operates the canvas: 12 tools (create, branch, merge, append, update, delete, focus, highlight, and branch-proposal / merge-plan / node-preview / chart cards) run in the browser, with a multi-step loop (up to 12 steps)

- **DeepSeek provider** — DeepSeek V4.1 Flash (default) and V4 Pro through DeepSeek's OpenAI-compatible API
- **Qwen provider (Alibaba Cloud Model Studio)** — Qwen3.7 Plus (default), Qwen4 Max and Qwen3.8 Flash, with a China (Beijing) / International (Singapore) region setting; `DASHSCOPE_BASE_URL` overrides the endpoint for workspace-specific domains
- **Fireworks AI provider** — open models through one API key: DeepSeek V4.1 Flash (default), DeepSeek V4 Pro, Kimi K3.1 Pro, Kimi K3, Qwen4 Max and GLM-5.3
- **Google Gemini for canvas chats** (#11) — Gemini 4 Hydrogen (default), Neon, Carbon and Gemini 3.8 Flash through the Gemini API's OpenAI-compatible endpoint
- Model suggestions per provider in Settings (the model field stays free text)
- Global and per-workspace system prompts, applied to chat replies (#30)
- Action buttons below each reply, ChatGPT-style, with a "Branch from this message" button (#27)
- App version in the Settings footer, with an "update available" notice from the npm registry (#28)
- Light, dark and system themes; English/Chinese interface; Markdown export of selected nodes; Chinese README; custom (OpenAI-compatible) provider with model list and connection test — community contributions (#25)
- Interactive landing page under `docs/` (#31)

### Changed

- Default models: `claude-opus-5-5`, `gpt-6.2-sol`, `gemini-4-hydrogen`; saved settings on the old built-in defaults move to the new ones
- Anthropic requests use API version `2026-10-21`, no longer send `temperature`, and use the server-side refusal fallback on supported models; a refusal with no text is shown as an error
- OpenAI requests send `temperature` only to models that accept it; the temperature slider is hidden for models that ignore it
- Sidebar agent: no longer picked by `AGENT_RUNTIME` / `ANTHROPIC_MODEL` / `OPENAI_MODEL` / `GEMINI_MODEL` on the BFF; it follows the Settings provider and model. The OpenAI agent uses the Responses API. (Python agent: new default models, `AGENT_TEMPERATURE` is now opt-in)
- Dependencies updated to their latest compatible versions, including zod 4 and `@hono/node-server` 2 (#37)

### Fixed

- `npm run dev:bff` crashing on a fresh clone because it required `apps/agent/.env`; the BFF now loads `apps/bff/.env` (or the legacy `apps/agent/.env`) only if present
- Help panel saying click-and-drag pans the canvas (it selects; panning is Space + drag)
- Sidebar agent leaving the root chat empty when it reused the starter "New Chat" node: the prompt now requires seeding it, and tool results tell the model when a node it renamed, created or branched from has no messages
- Anthropic chats failing with a 400 on current Claude models because `temperature` was always sent (#40)
- Automatic titles not generated on reasoning models (the 20-token limit was spent on reasoning) (#40)
- Automatic titles not generated when the interface language is not English (#26)
- Sidebar agent on Gemini failing after `gemini-2.0-flash` was shut down (#40)
- GitHub icon in the top bar linking to a fork instead of `caudal-labs/caudalflow` (#29)
- Sidebar agent not working: `/api/agent` was not proxied by the dev server, streamed plain text the client could not parse, and had no canvas tools

### Removed

- Unused BFF experiments `apps/bff/src/server-new.ts` and `apps/bff/src/server-old.ts` (#38, #39)
- Leftover CopilotKit stubs (`CopilotKitProviderShell`, `CanvasCopilotBridge`) and the stale `/api/copilotkit` dev proxy

### Security

- All 36 `npm audit` vulnerabilities fixed (3 critical, 12 high) (#37)

## [2.0.0] - 2026-05-18

### Added

- CopilotKit AI copilot sidebar — an agent that operates the canvas, not just talks about it
- LangGraph Python agent (`apps/agent/`) with multi-LLM support (Anthropic, OpenAI, Gemini)
- BFF server (`apps/bff/`) — CopilotKit Runtime endpoint + LLM proxy with CORS support
- 12 frontend tools the agent can call: create/branch/merge/delete/update/focus nodes, append messages, highlight findings, render previews/proposals/plans/charts
- Generative UI components inline in copilot chat: branch proposals, merge plans, node previews, charts (pie/bar/line via Recharts)
- Real-time canvas-to-agent state synchronization (debounced 80 ms)
- `npm run dev:copilot` — single command to launch frontend + BFF + agent concurrently
- CI: Python test job (pytest, Python 3.11/3.12/3.13 matrix) in parallel with Node job
- Release: PyPI publishing for agent package via OIDC trusted publishing (`agent-v*` tags)
- Google Gemini LLM provider support in the agent
- Color tags and labels on chat nodes — palette picker with 8 colors and custom text labels (#16)
- Copy-to-clipboard button on chat messages (#15)

### Changed

- **Breaking:** LLM API keys are now configured via `apps/agent/.env` instead of the browser Settings panel — the BFF proxies all LLM requests
- **Breaking:** Real LLM usage requires the BFF (`npm run dev:bff` or `npm run dev:copilot`); browser-only mode is limited to the mock provider
- Architecture expanded from browser-only to client-server with BFF and agent
- CI job renamed from `build` to `node` for clarity

### Fixed

- Label badge fallback styling used Tailwind class names instead of CSS values, rendering no styles when no color was set
- Stale closure in palette click-outside handler caused trim to use outdated label value

## [1.0.1] - 2026-03-28

### Added

- Welcome popup for first-time users explaining mock mode and guiding them to configure an LLM provider in Settings

## [1.0.0] - 2026-03-28

### Added

- Infinite canvas for AI conversations with pan, zoom, and node resizing
- Branch from any selected text to explore tangents with full parent context
- Multi-node merge: Shift+drag to select 2+ nodes and synthesize insights
- Anthropic provider (Claude Sonnet, Opus, Haiku) with streaming responses
- OpenAI provider (GPT-4o, GPT-4o-mini, o1) with streaming responses
- Mock provider for development and demos
- Workspace management with localStorage persistence and JSON export/import
- Markdown rendering with syntax highlighting in chat messages
- Minimize, maximize, and collapse node states
- `npx caudalflow` CLI for running locally without cloning the repo
- GitHub Actions CI (lint + test + build on PRs, Node 20/22 matrix)
- GitHub Actions release workflow with npm Trusted Publishing (OIDC)

[Unreleased]: https://github.com/caudal-labs/caudalflow/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/caudal-labs/caudalflow/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/caudal-labs/caudalflow/compare/v1.0.1...v2.0.0
[1.0.1]: https://github.com/caudal-labs/caudalflow/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/caudal-labs/caudalflow/releases/tag/v1.0.0
