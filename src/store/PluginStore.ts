import { Plugin } from "obsidian";
import { Agent, PluginSettings } from "../types";
import { GENERAL_CHAT_ID } from "../constants";

const DEFAULT_SETTINGS: PluginSettings = {
  agents: [],
  activeAgentId: GENERAL_CHAT_ID,
  openRouterKey: "",
};

export class PluginStore {
  private plugin: Plugin;
  private settings: PluginSettings;
  private changeCallbacks: Array<() => void> = [];

  constructor(plugin: Plugin) {
    this.plugin = plugin;
    this.settings = { ...DEFAULT_SETTINGS };
  }

  async load(): Promise<void> {
    const saved = await this.plugin.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved ?? {});
    if (!Array.isArray(this.settings.agents)) {
      this.settings.agents = [];
    }
  }

  async save(): Promise<void> {
    await this.plugin.saveData(this.settings);
    this.notify();
  }

  onChange(cb: () => void): () => void {
    this.changeCallbacks.push(cb);
    return () => {
      this.changeCallbacks = this.changeCallbacks.filter((c) => c !== cb);
    };
  }

  private notify(): void {
    this.changeCallbacks.forEach((cb) => cb());
  }

  getSettings(): Readonly<PluginSettings> {
    return this.settings;
  }

  getAgents(): Agent[] {
    return this.settings.agents;
  }

  getAgent(id: string): Agent | undefined {
    return this.settings.agents.find((a) => a.id === id);
  }

  async setAgents(agents: Agent[]): Promise<void> {
    this.settings.agents = agents;
    await this.save();
  }

  getActiveAgentId(): string {
    return this.settings.activeAgentId;
  }

  async setActiveAgentId(id: string): Promise<void> {
    this.settings.activeAgentId = id;
    await this.save();
  }

  getOpenRouterKey(): string {
    return this.settings.openRouterKey;
  }

  async setOpenRouterKey(key: string): Promise<void> {
    this.settings.openRouterKey = key;
    await this.save();
  }
}
