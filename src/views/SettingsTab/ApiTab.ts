import { PluginStore } from "../../store/PluginStore";

export class ApiTab {
  private containerEl: HTMLElement;
  private store: PluginStore;

  constructor(containerEl: HTMLElement, store: PluginStore) {
    this.containerEl = containerEl;
    this.store = store;
    this.render();
  }

  render(): void {
    this.containerEl.empty();

    const section = this.containerEl.createEl("div", { cls: "aichat-settings-section" });

    section.createEl("h3", { text: "OpenRouter API Key", cls: "aichat-settings-section__title" });
    section.createEl("p", {
      cls: "aichat-settings-section__desc",
      text: "Your key is stored locally in this vault and never sent anywhere except OpenRouter.",
    });

    const keyRow = section.createEl("div", { cls: "aichat-api-key-row" });
    const keyInput = keyRow.createEl("input", {
      type: "password",
      cls: "aichat-api-key-input",
      attr: { placeholder: "sk-or-..." },
    });
    keyInput.value = this.store.getOpenRouterKey();

    const toggleBtn = keyRow.createEl("button", {
      cls: "aichat-api-key-toggle",
      text: "Show",
      attr: { "aria-label": "Toggle visibility" },
    });
    toggleBtn.addEventListener("click", () => {
      const isPassword = keyInput.type === "password";
      keyInput.type = isPassword ? "text" : "password";
      toggleBtn.textContent = isPassword ? "Hide" : "Show";
    });

    const saveRow = section.createEl("div", { cls: "aichat-api-save-row" });
    const saveBtn = saveRow.createEl("button", {
      cls: "aichat-btn aichat-btn--primary",
      text: "Save Key",
    });
    const feedback = saveRow.createEl("span", { cls: "aichat-feedback" });

    saveBtn.addEventListener("click", async () => {
      const value = keyInput.value.trim();
      await this.store.setOpenRouterKey(value);
      feedback.textContent = "Saved!";
      feedback.className = "aichat-feedback aichat-feedback--success";
      setTimeout(() => { feedback.textContent = ""; }, 2000);
    });

    // Info block
    const info = section.createEl("div", { cls: "aichat-info-block" });
    info.createEl("p", {
      text: "Get your free API key at: openrouter.ai/keys",
      cls: "aichat-info-block__text",
    });
    info.createEl("p", {
      text: "Free models available: meta-llama/llama-3.1-8b-instruct:free, mistralai/mistral-7b-instruct:free, google/gemma-2-9b-it:free",
      cls: "aichat-info-block__text aichat-info-block__text--muted",
    });
  }
}
