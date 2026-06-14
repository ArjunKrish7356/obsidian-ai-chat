# AI Chat for Obsidian

A minimal, Cursor-inspired AI chat sidebar for [Obsidian](https://obsidian.md). Create multiple AI agents (each with its own system prompt and model), chat with streaming responses, and send selected note text straight into the conversation. Powered by [OpenRouter](https://openrouter.ai) so you can use free models.

## Features

- 💬 **Chat sidebar** that respects your current Obsidian theme.
- 🤖 **Multiple agents** — give each a name, system prompt, and model; switch between them from a dropdown.
- ✍️ **Send selection to chat** — select text in a note and send it as quoted context with a shortcut.
- ⚡ **Streaming responses** with full Markdown rendering.
- 🛠️ **Agent Builder** — a built-in agent that interviews you and generates a system prompt, then creates the new agent with one click.
- 🔑 **Bring your own key** — uses your OpenRouter API key (free models supported).

## Installation (manual)

This plugin isn't in the Community Plugins store yet, so install it manually:

1. Download / clone this repo into your vault's plugins folder:
   ```
   <YourVault>/.obsidian/plugins/obsidian-ai-chat/
   ```
   It must contain at least `manifest.json`, `main.js`, and `styles.css`.
2. In Obsidian, open **Settings → Community plugins** and enable **Community plugins** (turn off Restricted/Safe mode).
3. Find **AI Chat** in the installed plugins list and toggle it on.
4. If you don't see it, click the reload icon next to "Installed plugins" (or restart Obsidian).

### Building from source

If you cloned the source and `main.js` isn't present:

```bash
npm install
npm run build     # production build → main.js
# or
npm run dev       # watch mode while developing
```

## Setup

1. Get a free API key from [openrouter.ai/keys](https://openrouter.ai/keys).
2. In Obsidian: **Settings → AI Chat → API & Models**, paste your key, and save.

## Usage

| Action | How |
| --- | --- |
| Open the chat sidebar | `Cmd/Ctrl + Shift + L`, the ribbon icon, or the command palette |
| Send selected text to chat | Select text in a note → `Cmd/Ctrl + Shift + S` (added as quoted context, not auto-sent) |
| Send a message | `Enter` |
| New line in the message | `Shift + Enter` |
| New chat | `+` button in the sidebar header |
| Open settings | ⚙ button in the sidebar header |
| Switch agent | Dropdown at the top of the sidebar |

### Creating an agent

- **Quick way:** Settings → AI Chat → Agents → *New Agent*. Fill in name, model, and system prompt.
- **Guided way:** select the **Agent Builder** agent in the sidebar and tell it what you want. It asks a few questions, drafts a system prompt, and shows a **Create Agent** button to save it.

> Find model IDs at [openrouter.ai/models](https://openrouter.ai/models). Free models end in `:free` (e.g. `google/gemma-4-31b-it:free`).

## Notes

- Conversations are **not** persisted across sessions (each session starts fresh); agents and your API key are saved per-vault.
- Your API key is stored locally in the plugin's `data.json` and is never committed to git (see `.gitignore`).

## License

MIT
