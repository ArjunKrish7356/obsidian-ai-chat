import { App, PluginSettingTab } from "obsidian";
import { AgentManager } from "../../agents/AgentManager";
import { PluginStore } from "../../store/PluginStore";
import { AgentsTab } from "./AgentsTab";
import { ApiTab } from "./ApiTab";
import type AiChatPlugin from "../../main";

type TabId = "agents" | "api";

export class SettingsTab extends PluginSettingTab {
  private agentManager: AgentManager;
  private store: PluginStore;
  private onAgentChange: () => void;
  private activeTab: TabId = "agents";

  constructor(
    app: App,
    plugin: AiChatPlugin,
    agentManager: AgentManager,
    store: PluginStore,
    onAgentChange: () => void
  ) {
    super(app, plugin);
    this.agentManager = agentManager;
    this.store = store;
    this.onAgentChange = onAgentChange;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("aichat-settings");

    // Tab bar
    const tabBar = containerEl.createEl("div", { cls: "aichat-settings-tabs" });

    const tabDefs: { id: TabId; label: string }[] = [
      { id: "agents", label: "Agents" },
      { id: "api", label: "API & Models" },
    ];

    const contentEl = containerEl.createEl("div", { cls: "aichat-settings-content" });

    tabDefs.forEach(({ id, label }) => {
      const btn = tabBar.createEl("button", {
        cls: "aichat-settings-tab",
        text: label,
      });
      if (id === this.activeTab) btn.addClass("is-active");

      btn.addEventListener("click", () => {
        this.activeTab = id;
        tabBar.querySelectorAll(".aichat-settings-tab").forEach((el) => el.removeClass("is-active"));
        btn.addClass("is-active");
        this.renderTabContent(contentEl);
      });
    });

    this.renderTabContent(contentEl);
  }

  private renderTabContent(contentEl: HTMLElement): void {
    contentEl.empty();
    if (this.activeTab === "agents") {
      new AgentsTab(contentEl, this.agentManager, this.onAgentChange);
    } else {
      new ApiTab(contentEl, this.store);
    }
  }
}
