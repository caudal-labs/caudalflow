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
  <a href="./README.md">English</a> | <b>中文</b>
</p>

<h1 align="center">CaudalFlow</h1>

<p align="center">
  <strong>每个想法都值得一次探索。分支、比较、合并 — 让 AI 副驾驶操控画布。</strong>
</p>

<p align="center">
  CaudalFlow 是一个可视化 AI 对话画布。从任意一句话开分支，并行探索多个想法，再把各条线索合并成一个答案 — 支持 Claude、GPT、Gemini、DeepSeek、通义千问、Fireworks 上的开源模型，以及你自己的本地模型。
</p>

<p align="center">
  <a href="docs/media/caudalflow-demo.mp4"><img src="docs/media/caudalflow-demo.gif" width="800" alt="CaudalFlow 演示：分支、并行探索、合并"></a>
  <br>
  <a href="docs/media/caudalflow-demo.mp4"><strong>▶ 观看完整演示（1:35）</strong></a>
</p>

---

## 为什么

线性聊天把你困在一条线程里。追一个旁支，就会丢掉原来的思路；比较两种方案，就得在标签页之间来回复制粘贴。

CaudalFlow 给你一块无限画布，每段对话都是一个节点。选中一句话，就能开分支深入探索；选中两条线索，就能合并 — AI 会综合所有父节点的上下文，给出新的答案。这正是研究的真实过程：**发散、探索、收敛。**

---

## 功能特性

### 从任意内容分支

在回复中选中任意文本并点击 **分支**，或用回复下方的分支按钮从整条消息开分支。新节点继承父节点的上下文，AI 知道之前讨论过什么，并在此基础上继续。

### 合并线索

选中两个或更多节点，告诉 AI 要做什么 — *“比较这些”*、*“找出联系”*、*“给出结论”*。它会读取每个选中节点的完整对话，写出一个综合的答案。

### 能操控画布的 AI 副驾驶

助手侧边栏不只是谈论你的画布 — 它会动手搭建。让它 *“梳理西罗马帝国为何灭亡：分成经济、军事和气候三个分支，再合并出结论”*，它就会替你创建节点、分支和合并。它每一步都能看到完整的画布，可以创建、分支、合并、更新、聚焦和删除节点，高亮发现，并在聊天中渲染卡片：分支提案、合并计划、节点预览和图表。

副驾驶使用**与聊天相同的提供商、模型和 API Key** — 支持下表中除 Mock 外的所有提供商。

### 查找与回顾

- **全局搜索** — <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>F</kbd> 搜索画布上所有消息和标题，高亮匹配节点并在结果间跳转
- **书签** — 选中一段文字加入书签，在书签面板中一键跳回所在节点
- **工作区** — 不同项目使用不同画布，保存在浏览器中，支持 JSON 导入/导出和 Markdown 导出

### 保持整洁

- **自动排列** 一键整理整棵树
- 拖动时的 **网格吸附** 和 **对齐参考线**
- 节点的 **颜色标签和标注**；任意节点可折叠、最小化或最大化

### 个性化

- **系统提示词** — 设置中的全局提示词，以及可选的工作区提示词
- **浅色、深色和跟随系统** 主题
- **中文和英文** 界面

---

## LLM 提供商

| 提供商 | 模型 | 说明 |
|--------|------|------|
| **Anthropic** | Claude Opus 5.5（默认）、Sonnet 5.5、Haiku 5.5、Fable 5.2 | |
| **OpenAI** | GPT-6.2 Sol（默认）、GPT-6.2 Astra、GPT-6.1 Terra、GPT-6 Luna | |
| **Google Gemini** | Gemini 4 Hydrogen（默认）、Gemini 4 Neon、Gemini 4 Carbon、Gemini 3.8 Flash | |
| **DeepSeek** | DeepSeek V4.1 Flash（默认）、DeepSeek V4 Pro | 中国大陆可直接访问 |
| **通义千问（阿里云）** | Qwen3.7 Plus（默认）、Qwen4 Max、Qwen3.8 Flash | 中国大陆可直接访问；北京 / 新加坡地域 |
| **Fireworks AI** | DeepSeek V4.1 Flash（默认）、DeepSeek V4 Pro、Kimi K3.1 Pro、Kimi K3、Qwen4 Max、GLM-5.3 | 开源模型，一个 API Key |
| **Custom** | 任何兼容 OpenAI 的服务 — Ollama、LM Studio、vLLM、OpenRouter… | 使用你自己的接口地址 |
| **Mock** | 模拟回复 | 无需 Key 即可体验 |

设置中的模型字段可自由填写，提供商支持的任何模型都能用；上表是设置中给出的建议。

**通义千问的 API Key 区分地域：** 请在设置中选择中国（北京）或国际（新加坡），与你的阿里云百炼（Model Studio）API Key 创建地域一致。如需使用业务空间专属的接入地址，请在 BFF 上设置 `DASHSCOPE_BASE_URL`。

---

## 快速开始

需要 **Node.js 20.12+**。

```bash
git clone https://github.com/caudal-labs/caudalflow.git
cd caudalflow
npm install
```

**无需 Key 先体验**（仅 Mock 提供商）：

```bash
npm run dev            # http://localhost:5173
```

**使用真实模型和副驾驶** — 在两个终端中分别运行 BFF 和前端：

```bash
npm run dev:bff        # BFF：http://localhost:4000
npm run dev:ui         # 前端：http://localhost:5173
```

然后打开 **设置**，选择提供商并粘贴你的 API Key 即可 — 不需要任何配置文件。

更希望把 Key 放在服务端？将 `apps/bff/.env.example` 复制为 `apps/bff/.env`，填入你要用的 Key（`ANTHROPIC_API_KEY`、`OPENAI_API_KEY`、`GEMINI_API_KEY`、`DEEPSEEK_API_KEY`、`DASHSCOPE_API_KEY`、`FIREWORKS_API_KEY`）。设置中填写的 Key 优先于服务端的 Key。

> **你的 Key 去了哪里：** 在设置中填写的 Key 保存在你的浏览器（localStorage）中，每次请求时发送给 BFF，再由 BFF 转发给提供商。BFF 不会保存它。

### 部署到 Vercel

1. Fork 本仓库
2. 在 [vercel.com/new](https://vercel.com/new) 导入你的 Fork
3. 部署 — `vercel.json` 会托管前端，并把 BFF 作为 `/api` 下的函数运行

无需设置环境变量：访问者在设置中填写自己的 Key。

> **公开部署时请谨慎设置服务端 Key。** 如果在 Vercel 环境变量中设置了提供商 Key，任何能打开你部署的人都可以使用它们。只在有身份验证或用户可信时这样做。在 Vercel 上，副驾驶也会拒绝设置中填写的 Custom 接口地址，除非你用 `AGENT_CUSTOM_BASE_URL` 指定一个。

---

## 画布操作

| 操作 | 方法 |
|------|------|
| 新建节点 | 双击画布，或点击 **+** 按钮 |
| 平移 | 按住 <kbd>空格</kbd> 并拖动 |
| 缩放 | 滚动鼠标滚轮，或使用缩放按钮 |
| 多选节点 | 在空白画布上拖出矩形，或 <kbd>Shift</kbd>+拖动 |
| 从文本分支 | 在回复中选中文本 → **分支** |
| 从整条回复分支 | 回复下方的分支按钮 |
| 合并 | 选中 2 个以上节点 → 在弹窗中输入要做什么 |
| 搜索 | <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>F</kbd>，然后 <kbd>Enter</kbd> / <kbd>Shift</kbd>+<kbd>Enter</kbd> |
| 加入书签 | 在回复中选中文本 → **书签** |
| 删除节点 | 选中后按 <kbd>Delete</kbd> 或 <kbd>X</kbd>，或点击节点的 **×** 按钮 |
| 连接节点 | 从节点的连接点拖到另一个节点 |
| 新建相连节点 | 从节点的连接点拖到空白画布 |
| 关闭弹窗 | <kbd>Esc</kbd> |

---

## 工作原理

```
浏览器（React）
 ├─ 画布：聊天节点、分支、合并        ──  /api/llm   ──┐
 └─ 副驾驶侧边栏（工具在浏览器中执行） ──  /api/agent ──┤
                                                       ▼
                                      BFF（Hono · Vercel AI SDK）
                                      两者共用一张提供商表
                                                       │
        Anthropic · OpenAI · Gemini · DeepSeek · 通义千问 · Fireworks · OpenAI 兼容
```

- **画布** — 基于 [@xyflow/react](https://reactflow.dev/)。每段对话都是一个节点，边上记录分支或合并的上下文。状态保存在 Zustand store 中（`flowStore`、`chatStore`、`settingsStore`、`workspaceStore` 等），并自动保存到 localStorage。
- **分支** — 子节点的系统提示词包含父节点的对话，后续追问会保留这些上下文。
- **合并** — 合并节点的系统提示词包含每个父节点的问答摘要，AI 会基于所有父节点回答你的指令。
- **副驾驶** — 每一步，浏览器把对话、最新的画布快照和你的提供商设置发送到 `/api/agent`；BFF 流式返回文本和工具调用；浏览器在画布上执行这些工具调用，并循环直到模型完成（最多 12 步）。
- **提供商** — 前端通过一个小巧的 `LLMProvider` 接口对接所有提供商，BFF 为聊天和副驾驶维护同一张提供商表（`apps/bff/src/providers.ts`），因此两者支持的提供商始终一致。

---

## 开发

```bash
npm run dev            # 带热更新的前端（无需 BFF 即可使用 Mock）
npm run dev:bff        # BFF：LLM 代理 + 副驾驶 agent（端口 4000）
npm run build          # 类型检查 + 生产构建
npm run lint           # ESLint
npm test               # 单元测试（Vitest）
npm run preview        # 预览生产构建
```

### 项目结构

```
src/
├── components/
│   ├── canvas/        # 画布、控制栏、搜索、合并弹窗、对齐参考线
│   ├── copilot/       # 副驾驶侧边栏、工具卡片、画布操作
│   ├── nodes/         # ChatNode、消息、输入框、选区弹窗
│   ├── edges/         # TopicEdge
│   └── ui/            # 设置、书签面板、帮助、工作区
├── hooks/             # 聊天、agent 循环、搜索、持久化、文本选择
├── i18n/              # en.json、zh.json
├── stores/            # flow、chat、settings、workspace、书签、高亮
├── services/
│   ├── llm.ts         # 流式请求编排
│   ├── agent/         # 副驾驶：工具定义、agent 循环、SSE 客户端
│   └── providers/     # 各提供商实现 + 模型目录（models.ts）
├── types/
└── utils/             # 提示词、布局、搜索、对齐、分支

apps/
├── bff/               # Hono BFF：/api/llm 代理 + /api/agent 副驾驶
├── agent/             # 旧版 Python LangGraph agent（应用已不再使用）
└── mcp/               # 预留给 MCP 集成
```

### 添加提供商

在 `src/services/providers/` 中实现提供商并注册，添加默认配置和设置项，再在 `apps/bff/src/providers.ts` 中添加一条记录 — 这一条记录就能让它同时用于聊天和副驾驶。详细步骤见 [CONTRIBUTING.md](CONTRIBUTING.md#adding-a-new-llm-provider)。

---

## 最新变化

**2.1 版本**新增 DeepSeek、通义千问、Fireworks AI 和 Gemini；支持所有提供商的副驾驶；全局搜索、书签、网格吸附和对齐参考线；系统提示词；消息操作按钮；以及最新的 Claude、GPT 和 Gemini 模型。完整历史见 [CHANGELOG](CHANGELOG.md)。

## 贡献

欢迎贡献 — 问题反馈、想法和 Pull Request 都可以。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解开发环境、代码风格和 PR 流程，也可以从标记为 `good first issue` 的 issue 开始。

## 许可证

[MIT](LICENSE) — 随意使用、Fork 和二次开发。

---

<p align="center">
  由 <a href="https://github.com/caudal-labs">Caudal Labs</a> 和 <a href="https://github.com/caudal-labs/caudalflow/graphs/contributors">贡献者们</a> 共同打造
</p>
