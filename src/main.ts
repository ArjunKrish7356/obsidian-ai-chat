import { Plugin, WorkspaceLeaf } from "obsidian";
import { PluginStore } from "./store/PluginStore";
import { AgentManager } from "./agents/AgentManager";
import { OpenRouterClient } from "./api/OpenRouterClient";
import { ChatSidebarView } from "./views/ChatSidebar/ChatSidebarView";
import { SettingsTab } from "./views/SettingsTab/SettingsTab";
import { CHAT_VIEW_TYPE, OPEN_SIDEBAR_COMMAND, SEND_SELECTION_COMMAND } from "./constants";
import { getSelectedText } from "./utils/selection";

export default class AiChatPlugin extends Plugin {
  store!: PluginStore;
  agentManager!: AgentManager;
  apiClient!: OpenRouterClient;

  async onload(): Promise<void> {
    this.store = new PluginStore(this);
    await this.store.load();

    this.agentManager = new AgentManager(this.store);
    this.apiClient = new OpenRouterClient();

    this.registerView(CHAT_VIEW_TYPE, (leaf) => {
      return new ChatSidebarView(leaf, this.agentManager, this.store, this.apiClient);
    });

    this.addCommand({
      id: OPEN_SIDEBAR_COMMAND,
      name: "Open AI Chat sidebar",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "l" }],
      callback: () => this.openSidebar(),
    });

    this.addCommand({
      id: SEND_SELECTION_COMMAND,
      name: "Send selection to AI Chat",
      hotkeys: [{ modifiers: ["Mod", "Shift"], key: "s" }],
      editorCallback: (editor, view) => {
        const text = editor.getSelection().trim();
        if (text) {
          this.openSidebarWithContext(text);
        } else {
          this.openSidebar();
        }
      },
    });

    this.addRibbonIcon("message-square", "AI Chat", () => this.openSidebar());

    this.addSettingTab(
      new SettingsTab(this.app, this, this.agentManager, this.store, () => {
        this.refreshSidebarAgentList();
      })
    );
  }

  onunload(): void {
    this.app.workspace.detachLeavesOfType(CHAT_VIEW_TYPE);
  }

  private async openSidebar(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(CHAT_VIEW_TYPE);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return;
    }
    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) return;
    await leaf.setViewState({ type: CHAT_VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
  }

  private async openSidebarWithContext(text: string): Promise<void> {
    await this.openSidebar();
    // Small delay to ensure the view is mounted
    setTimeout(() => {
      const leaves = this.app.workspace.getLeavesOfType(CHAT_VIEW_TYPE);
      if (leaves.length > 0) {
        const view = leaves[0].view as ChatSidebarView;
        view.setContext(text);
      }
    }, 100);
  }

  private refreshSidebarAgentList(): void {
    const leaves = this.app.workspace.getLeavesOfType(CHAT_VIEW_TYPE);
    leaves.forEach((leaf) => {
      const view = leaf.view as ChatSidebarView;
      view.refreshAgentList();
    });
  }
}
