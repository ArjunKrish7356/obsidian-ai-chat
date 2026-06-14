import { App, Component } from "obsidian";
import { Message } from "../../types";
import { renderMarkdown } from "../../utils/markdown";

export class MessageList extends Component {
  private containerEl: HTMLElement;
  private app: App;
  private scrollEl!: HTMLElement;
  private streamingEl: HTMLElement | null = null;
  private streamingContent = "";

  constructor(containerEl: HTMLElement, app: App) {
    super();
    this.containerEl = containerEl;
    this.app = app;
    this.render();
  }

  private render(): void {
    this.scrollEl = this.containerEl.createEl("div", { cls: "aichat-messages" });
  }

  async setMessages(messages: Message[]): Promise<void> {
    this.scrollEl.empty();
    this.streamingEl = null;
    this.streamingContent = "";

    for (const msg of messages) {
      await this.appendMessage(msg);
    }
    this.scrollToBottom();
  }

  private async appendMessage(msg: Message): Promise<HTMLElement> {
    const bubble = this.scrollEl.createEl("div", {
      cls: `aichat-message aichat-message--${msg.role}`,
    });

    if (msg.role === "user") {
      bubble.createEl("div", { cls: "aichat-message__content", text: msg.content });
    } else {
      const contentEl = bubble.createEl("div", { cls: "aichat-message__content" });
      await renderMarkdown(msg.content, contentEl, this.app, this);
    }

    return bubble;
  }

  beginStreaming(): void {
    this.streamingContent = "";
    const bubble = this.scrollEl.createEl("div", {
      cls: "aichat-message aichat-message--assistant aichat-message--streaming",
    });
    this.streamingEl = bubble.createEl("div", { cls: "aichat-message__content" });
    this.streamingEl.createEl("span", { cls: "aichat-typing-indicator", text: "●●●" });
    this.scrollToBottom();
  }

  appendStreamChunk(text: string): void {
    if (!this.streamingEl) return;
    this.streamingContent += text;
    this.streamingEl.textContent = this.streamingContent;
    this.scrollToBottom();
  }

  async finalizeStreaming(fullContent: string): Promise<void> {
    if (!this.streamingEl) return;
    const el = this.streamingEl;
    this.streamingEl = null;
    this.streamingContent = "";
    el.closest(".aichat-message")?.removeClass("aichat-message--streaming");
    await renderMarkdown(fullContent, el, this.app, this);
    this.scrollToBottom();
  }

  showError(text: string): void {
    if (this.streamingEl) {
      const bubble = this.streamingEl.closest(".aichat-message");
      bubble?.remove();
      this.streamingEl = null;
    }
    const errEl = this.scrollEl.createEl("div", { cls: "aichat-message aichat-message--error" });
    errEl.createEl("span", { cls: "aichat-message__content", text: `⚠ ${text}` });
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    this.scrollEl.scrollTop = this.scrollEl.scrollHeight;
  }
}
