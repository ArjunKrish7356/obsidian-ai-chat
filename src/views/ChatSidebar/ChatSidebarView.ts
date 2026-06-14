import { ItemView, WorkspaceLeaf } from "obsidian";
import { CHAT_VIEW_TYPE } from "../../constants";
import { ChatSidebar } from "./ChatSidebar";
import { AgentManager } from "../../agents/AgentManager";
import { PluginStore } from "../../store/PluginStore";
import { OpenRouterClient } from "../../api/OpenRouterClient";

export class ChatSidebarView extends ItemView {
  private sidebar: ChatSidebar | null = null;
  private agentManager: AgentManager;
  private store: PluginStore;
  private apiClient: OpenRouterClient;

  constructor(
    leaf: WorkspaceLeaf,
    agentManager: AgentManager,
    store: PluginStore,
    apiClient: OpenRouterClient
  ) {
    super(leaf);
    this.agentManager = agentManager;
    this.store = store;
    this.apiClient = apiClient;
  }

  getViewType(): string {
    return CHAT_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "AI Chat";
  }

  getIcon(): string {
    return "message-square";
  }

  async onOpen(): Promise<void> {
    this.sidebar = new ChatSidebar(
      this.containerEl,
      this.app,
      this.agentManager,
      this.store,
      this.apiClient
    );
  }

  async onClose(): Promise<void> {
    this.sidebar?.destroy();
    this.sidebar = null;
  }

  setContext(text: string): void {
    this.sidebar?.setContext(text);
  }

  refreshAgentList(): void {
    this.sidebar?.refreshAgentList();
  }
}
