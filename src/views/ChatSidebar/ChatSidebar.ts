import { App } from "obsidian";
import { Agent, Message, ChatSession } from "../../types";
import { AgentManager } from "../../agents/AgentManager";
import { PluginStore } from "../../store/PluginStore";
import { OpenRouterClient } from "../../api/OpenRouterClient";
import { AgentDropdown } from "./AgentDropdown";
import { MessageList } from "./MessageList";
import { InputArea } from "./InputArea";

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export class ChatSidebar {
  private containerEl: HTMLElement;
  private app: App;
  private agentManager: AgentManager;
  private store: PluginStore;
  private apiClient: OpenRouterClient;

  private session: ChatSession;
  private isStreaming = false;
  private streamBuffer = "";

  private dropdown!: AgentDropdown;
  private messageList!: MessageList;
  private inputArea!: InputArea;

  private dropdownWrapEl!: HTMLElement;

  constructor(
    containerEl: HTMLElement,
    app: App,
    agentManager: AgentManager,
    store: PluginStore,
    apiClient: OpenRouterClient
  ) {
    this.containerEl = containerEl;
    this.app = app;
    this.agentManager = agentManager;
    this.store = store;
    this.apiClient = apiClient;

    const activeId = store.getActiveAgentId();
    this.session = { agentId: activeId, messages: [] };

    this.render();
  }

  private render(): void {
    this.containerEl.empty();
    this.containerEl.addClass("aichat-sidebar");

    // Header
    const header = this.containerEl.createEl("div", { cls: "aichat-header" });

    this.dropdownWrapEl = header.createEl("div", { cls: "aichat-header__dropdown-wrap" });

    this.dropdown = new AgentDropdown(this.dropdownWrapEl, (agent) => {
      this.switchAgent(agent);
    });

    const newChatBtn = header.createEl("button", {
      cls: "aichat-header__icon-btn",
      attr: { "aria-label": "New chat" },
    });
    newChatBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`;
    newChatBtn.addEventListener("click", () => this.newChat());

    const settingsBtn = header.createEl("button", {
      cls: "aichat-header__icon-btn",
      attr: { "aria-label": "Open settings" },
    });
    settingsBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;
    settingsBtn.addEventListener("click", () => this.openSettings());

    // Message list
    const messagesWrap = this.containerEl.createEl("div", { cls: "aichat-messages-wrap" });
    this.messageList = new MessageList(messagesWrap, this.app);

    // Input area
    const inputWrap = this.containerEl.createEl("div", { cls: "aichat-input-wrap" });
    this.inputArea = new InputArea(
      inputWrap,
      (text, context) => this.handleSend(text, context),
      (payload) => this.handleCreateAgent(payload)
    );

    this.refreshDropdown();
    this.showWelcome();
  }

  private refreshDropdown(): void {
    this.dropdown.setAgents(this.agentManager.getAll(), this.session.agentId);
  }

  private showWelcome(): void {
    // Empty state — MessageList will show nothing, which is fine
  }

  private switchAgent(agent: Agent): void {
    this.session = { agentId: agent.id, messages: [] };
    this.store.setActiveAgentId(agent.id);
    this.messageList.setMessages([]);
    this.inputArea.clearContext();
    this.inputArea.focus();
  }

  private newChat(): void {
    this.session.messages = [];
    this.messageList.setMessages([]);
    this.inputArea.clearContext();
    this.inputArea.focus();
  }

  private async handleSend(text: string, context: string | null): Promise<void> {
    if (this.isStreaming) return;

    const agent = this.agentManager.getById(this.session.agentId);
    if (!agent) return;

    const apiKey = this.store.getOpenRouterKey();
    if (!apiKey) {
      this.messageList.showError("No OpenRouter API key set. Go to Settings → API & Models.");
      return;
    }

    const userContent = context ? `Context:\n> ${context.replace(/\n/g, "\n> ")}\n\n${text}` : text;

    const userMsg: Message = {
      id: uid(),
      role: "user",
      content: userContent,
      timestamp: Date.now(),
    };

    this.session.messages.push(userMsg);
    await this.messageList.setMessages([...this.session.messages]);

    this.isStreaming = true;
    this.streamBuffer = "";
    this.inputArea.setStreaming(true);
    this.messageList.beginStreaming();

    const apiMessages = [
      { role: "system" as const, content: agent.systemPrompt },
      ...this.session.messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    ];

    await this.apiClient.streamChat(
      apiMessages,
      agent.model,
      apiKey,
      (chunk) => {
        this.streamBuffer += chunk;
        this.messageList.appendStreamChunk(chunk);
      },
      async () => {
        const assistantMsg: Message = {
          id: uid(),
          role: "assistant",
          content: this.streamBuffer,
          timestamp: Date.now(),
        };
        this.session.messages.push(assistantMsg);
        await this.messageList.finalizeStreaming(this.streamBuffer);
        this.inputArea.checkForCreateAgentMarker(this.streamBuffer);
        this.streamBuffer = "";
        this.isStreaming = false;
        this.inputArea.setStreaming(false);
      },
      (err) => {
        const model = agent.model;
        this.messageList.showError(`${err}\n(model: ${model})`);
        this.streamBuffer = "";
        this.isStreaming = false;
        this.inputArea.setStreaming(false);
      }
    );
  }

  private async handleCreateAgent(payload: { name: string; model: string; systemPrompt: string }): Promise<void> {
    await this.agentManager.create({
      name: payload.name,
      model: payload.model,
      systemPrompt: payload.systemPrompt,
    });
    this.refreshDropdown();
  }

  private openSettings(): void {
    const setting = (this.app as unknown as { setting?: { open(): void; openTabById(id: string): void } }).setting;
    if (!setting) return;
    setting.open();
    setting.openTabById("obsidian-ai-chat");
  }

  setContext(text: string): void {
    this.inputArea.setContext(text);
    this.inputArea.focus();
  }

  refreshAgentList(): void {
    this.refreshDropdown();
  }

  destroy(): void {
    this.apiClient.abort();
  }
}
