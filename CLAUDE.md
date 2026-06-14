# AI Chat — Obsidian Plugin

Multi-agent AI chat sidebar for Obsidian, powered by OpenRouter (free models). Cursor-inspired UI that respects the active Obsidian theme.

## What it does

- **Chat sidebar** in the right split with a dropdown agent switcher, "new chat" (`+`) and settings (⚙) buttons in the header.
- **Multiple agents**, each with name / system prompt / model. Stored per-vault via `plugin.saveData()`.
- **Two built-in agents** (injected at runtime, never persisted, can't be edited/deleted):
  - `General Chat` — general-purpose assistant; the default selected agent.
  - `Agent Builder` — walks the user through designing a new agent's system prompt, then emits a `<!-- CREATE_AGENT:{...} -->` marker the UI turns into a one-click "Create Agent" banner.
- **Send selection to chat**: `Cmd+Shift+S` puts the editor selection into the input as a quoted block (not auto-sent). `Cmd+Shift+L` opens the sidebar.
- **Streaming responses** with markdown rendering, with a non-streaming fallback (see below).
- Settings tab: "Agents" (list + slide-in detail form) and "API & Models" (OpenRouter key).

## Architecture

```
main.ts                     — plugin entry: store, commands, ribbon, view, settings
constants.ts                — IDs, command names, markers, DEFAULT_MODEL
types.ts                    — Agent, Message, ChatSession, PluginSettings
store/PluginStore.ts        — wraps load/saveData; typed getters/setters; onChange()
agents/
  defaults.ts               — GENERAL_CHAT + AGENT_BUILDER built-in agents
  AgentManager.ts           — getAll/getById/create/update/delete; protects built-ins
api/OpenRouterClient.ts     — streamChat() via fetch + requestUrl fallback
views/
  ChatSidebar/              — ChatSidebarView (ItemView) → ChatSidebar → AgentDropdown,
                              MessageList, InputArea
  SettingsTab/              — SettingsTab → AgentsTab, ApiTab
utils/                      — selection.ts, markdown.ts
styles/chat.css, styles/*   — readable source CSS
styles.css                  — minified bundle Obsidian actually loads (keep in sync!)
```

Built via esbuild (`npm run build` / `npm run dev`). Output: `main.js`.

## Key learnings / gotchas (don't repeat these)

1. **`styles.css` (root) is what Obsidian loads — NOT `styles/chat.css`.** The `styles/` files are just readable source. Every CSS change must be made in BOTH or it won't show up. Easy to forget.

2. **Status bar overlaps the right sidebar bottom.** Obsidian's global status bar ("X words / synced…") floats over the bottom of right-split views, hiding the input/error. Fix: add bottom padding to the bottom-most element (`.aichat-input-wrap` uses `calc(8px + var(--size-4-8, 32px))`).

3. **`setIcon()` was unreliable here; use inline `<svg>` instead.** The send button (inline SVG) rendered; header buttons via `setIcon()` did not. Match the proven approach.

4. **Inline SVGs need an explicit CSS size or they collapse to a dot.** An Obsidian global rule shrinks unclassed `<svg>`. Target the raw element: `.your-btn svg { width:16px; height:16px; flex-shrink:0 }`. Note `setIcon` adds class `.svg-icon`; a raw `innerHTML` SVG has no class, so a `.svg-icon` selector won't match it.

5. **OpenRouter + native `fetch` can hit CORS** from Obsidian's renderer (`app://obsidian.md`), failing with a generic `TypeError: Failed to fetch`. `OpenRouterClient` tries streaming `fetch` first, then falls back to Obsidian's `requestUrl` (bypasses CORS, but can't stream). `requestUrl` doesn't support streaming — that's why fetch is primary.

6. **`HTTP-Referer` must be a valid URL** for OpenRouter app attribution (use `https://obsidian.md`), not an arbitrary string.

7. **Verify the model id against the live list** (`https://openrouter.ai/api/v1/models`) before assuming a model is wrong. `google/gemma-4-31b-it:free` is valid; the real failure was CORS + the hidden error bubble.

8. **Built-in agents are runtime-injected, not stored.** `AgentManager` prepends them in `getAll()` / resolves them in `getById()`, and `BUILT_IN_IDS` guards `update`/`delete`. Don't persist them or they'll duplicate.

9. **`ItemView` renders into `this.containerEl`** here (the whole leaf, header included). It works, but is non-idiomatic (`this.contentEl` is the usual target). Be aware if layout behaves oddly.

10. **Streaming uses `fetch` + `ReadableStream` + `TextDecoder`**, parsing SSE `data:` lines and the `[DONE]` sentinel. `AbortController` cancels in-flight requests on view close / new send.

## Conventions

- All UI colors use Obsidian CSS variables (`--background-primary`, `--interactive-accent`, `--text-normal`, …) for theme compatibility. Exception: error bubbles use hardcoded dark-red so they're readable on every theme.
- Default model: `DEFAULT_MODEL` in `constants.ts` (`google/gemma-4-31b-it:free`).
- Agent IDs: built-ins are fixed slugs; user agents are `agent-${Date.now()}-${random}`.
