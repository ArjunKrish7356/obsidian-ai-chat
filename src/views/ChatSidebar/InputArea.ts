import { Agent } from "../../types";
import { CREATE_AGENT_MARKER, CREATE_AGENT_MARKER_END } from "../../constants";

interface CreateAgentPayload {
  name: string;
  model: string;
  systemPrompt: string;
}

export class InputArea {
  private containerEl: HTMLElement;
  private onSend: (text: string, context: string | null) => void;
  private onCreateAgent: (payload: CreateAgentPayload) => void;

  private quoteBlockEl!: HTMLElement;
  private textareaEl!: HTMLTextAreaElement;
  private sendBtnEl!: HTMLButtonElement;
  private createAgentBannerEl!: HTMLElement;

  private contextText: string | null = null;
  private isStreaming = false;
  private pendingCreatePayload: CreateAgentPayload | null = null;

  constructor(
    containerEl: HTMLElement,
    onSend: (text: string, context: string | null) => void,
    onCreateAgent: (payload: CreateAgentPayload) => void
  ) {
    this.containerEl = containerEl;
    this.onSend = onSend;
    this.onCreateAgent = onCreateAgent;
    this.render();
  }

  private render(): void {
    // Quote block (hidden by default)
    this.quoteBlockEl = this.containerEl.createEl("div", { cls: "aichat-quote-block" });
    this.quoteBlockEl.hide();

    const quoteText = this.quoteBlockEl.createEl("span", { cls: "aichat-quote-block__text" });
    const dismissBtn = this.quoteBlockEl.createEl("button", {
      cls: "aichat-quote-block__dismiss",
      text: "×",
      attr: { "aria-label": "Remove context" },
    });
    dismissBtn.addEventListener("click", () => this.clearContext());

    // Input row
    const inputRow = this.containerEl.createEl("div", { cls: "aichat-input-row" });

    this.textareaEl = inputRow.createEl("textarea", {
      cls: "aichat-textarea",
      attr: { placeholder: "Ask anything… (Enter to send, Shift+Enter for newline)", rows: "1" },
    });

    this.sendBtnEl = inputRow.createEl("button", {
      cls: "aichat-send-btn",
      attr: { "aria-label": "Send" },
    });
    this.sendBtnEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;

    // Create agent banner (hidden by default)
    this.createAgentBannerEl = this.containerEl.createEl("div", { cls: "aichat-create-banner" });
    this.createAgentBannerEl.hide();

    const bannerText = this.createAgentBannerEl.createEl("span", {
      cls: "aichat-create-banner__text",
      text: "Agent ready to create",
    });

    const createBtn = this.createAgentBannerEl.createEl("button", {
      cls: "aichat-create-banner__btn",
      text: "Create Agent",
    });
    createBtn.addEventListener("click", () => this.confirmCreateAgent());

    const dismissBanner = this.createAgentBannerEl.createEl("button", {
      cls: "aichat-create-banner__dismiss",
      text: "×",
      attr: { "aria-label": "Dismiss" },
    });
    dismissBanner.addEventListener("click", () => {
      this.createAgentBannerEl.hide();
      this.pendingCreatePayload = null;
    });

    // Events
    this.textareaEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        this.submit();
      }
    });

    this.textareaEl.addEventListener("input", () => {
      this.autoResize();
    });

    this.sendBtnEl.addEventListener("click", () => this.submit());
  }

  setContext(text: string): void {
    this.contextText = text;
    const quoteText = this.quoteBlockEl.querySelector(".aichat-quote-block__text");
    if (quoteText) quoteText.textContent = text.length > 200 ? text.slice(0, 200) + "…" : text;
    this.quoteBlockEl.show();
    this.textareaEl.focus();
  }

  clearContext(): void {
    this.contextText = null;
    this.quoteBlockEl.hide();
  }

  setStreaming(value: boolean): void {
    this.isStreaming = value;
    this.textareaEl.disabled = value;
    this.sendBtnEl.disabled = value;
    this.sendBtnEl.toggleClass("is-loading", value);
  }

  checkForCreateAgentMarker(content: string): void {
    const start = content.indexOf(CREATE_AGENT_MARKER);
    if (start === -1) return;
    const end = content.indexOf(CREATE_AGENT_MARKER_END, start + CREATE_AGENT_MARKER.length);
    if (end === -1) return;

    const jsonStr = content.slice(start + CREATE_AGENT_MARKER.length, end).trim();
    try {
      const payload: CreateAgentPayload = JSON.parse(jsonStr);
      if (payload.name && payload.model && payload.systemPrompt) {
        this.pendingCreatePayload = payload;
        const bannerText = this.createAgentBannerEl.querySelector(".aichat-create-banner__text");
        if (bannerText) bannerText.textContent = `Create agent: "${payload.name}"`;
        this.createAgentBannerEl.show();
      }
    } catch {
      // malformed marker — ignore
    }
  }

  private confirmCreateAgent(): void {
    if (!this.pendingCreatePayload) return;
    this.onCreateAgent(this.pendingCreatePayload);
    this.createAgentBannerEl.hide();
    this.pendingCreatePayload = null;
  }

  private submit(): void {
    if (this.isStreaming) return;
    const text = this.textareaEl.value.trim();
    if (!text) return;
    this.onSend(text, this.contextText);
    this.textareaEl.value = "";
    this.autoResize();
    this.clearContext();
  }

  private autoResize(): void {
    this.textareaEl.style.height = "auto";
    this.textareaEl.style.height = Math.min(this.textareaEl.scrollHeight, 200) + "px";
  }

  focus(): void {
    this.textareaEl.focus();
  }
}
