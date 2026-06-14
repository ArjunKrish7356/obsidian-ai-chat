import { Agent } from "../../types";
import { AgentManager } from "../../agents/AgentManager";
import { DEFAULT_MODEL } from "../../constants";

export class AgentsTab {
  private containerEl: HTMLElement;
  private agentManager: AgentManager;
  private selectedAgentId: string | null = null;
  private onAgentChange: () => void;

  private listEl!: HTMLElement;
  private detailEl!: HTMLElement;

  constructor(
    containerEl: HTMLElement,
    agentManager: AgentManager,
    onAgentChange: () => void
  ) {
    this.containerEl = containerEl;
    this.agentManager = agentManager;
    this.onAgentChange = onAgentChange;
    this.render();
  }

  render(): void {
    this.containerEl.empty();

    const layout = this.containerEl.createEl("div", { cls: "aichat-agents-layout" });

    // Left column
    const leftCol = layout.createEl("div", { cls: "aichat-agents-left" });
    const searchInput = leftCol.createEl("input", {
      type: "text",
      cls: "aichat-agents-search",
      attr: { placeholder: "Search agents…" },
    });

    this.listEl = leftCol.createEl("div", { cls: "aichat-agents-list" });

    const newAgentBtn = leftCol.createEl("button", {
      cls: "aichat-btn aichat-btn--ghost aichat-agents-new-btn",
      text: "+ New Agent",
    });
    newAgentBtn.addEventListener("click", () => this.openNewAgentForm());

    // Right column
    this.detailEl = layout.createEl("div", { cls: "aichat-agents-detail" });
    this.detailEl.createEl("p", {
      cls: "aichat-agents-detail__empty",
      text: "Select an agent to view or edit.",
    });

    searchInput.addEventListener("input", () => {
      this.renderList(searchInput.value);
    });

    this.renderList("");
  }

  private renderList(query: string): void {
    const lower = query.toLowerCase();
    const agents = this.agentManager.getAll().filter(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        a.model.toLowerCase().includes(lower)
    );

    this.listEl.empty();

    agents.forEach((agent) => {
      const row = this.listEl.createEl("div", {
        cls: "aichat-agents-list__row",
      });
      if (agent.id === this.selectedAgentId) row.addClass("is-selected");
      if (agent.isBuiltIn) row.addClass("is-built-in");

      const info = row.createEl("div", { cls: "aichat-agents-list__info" });
      info.createEl("span", { cls: "aichat-agents-list__name", text: agent.name });
      info.createEl("span", { cls: "aichat-agents-list__model", text: agent.model });

      if (agent.isBuiltIn) {
        row.createEl("span", { cls: "aichat-agents-list__badge", text: "built-in" });
      }

      row.addEventListener("click", () => {
        this.selectedAgentId = agent.id;
        this.renderList(query);
        this.openDetailForm(agent);
      });
    });

    if (agents.length === 0) {
      this.listEl.createEl("div", { cls: "aichat-agents-list__empty", text: "No agents found." });
    }
  }

  private openDetailForm(agent: Agent): void {
    this.detailEl.empty();

    if (agent.isBuiltIn) {
      this.detailEl.createEl("p", {
        cls: "aichat-agents-detail__readonly",
        text: `"${agent.name}" is a built-in agent and cannot be edited.`,
      });

      const modelLabel = this.detailEl.createEl("label", { cls: "aichat-form-label", text: "Model" });
      const modelEl = this.detailEl.createEl("input", {
        type: "text",
        cls: "aichat-form-input",
        attr: { disabled: "true" },
      });
      modelEl.value = agent.model;

      const promptLabel = this.detailEl.createEl("label", { cls: "aichat-form-label", text: "System Prompt" });
      const promptEl = this.detailEl.createEl("textarea", {
        cls: "aichat-form-textarea",
        attr: { disabled: "true", rows: "12" },
      });
      promptEl.value = agent.systemPrompt;
      return;
    }

    this.renderForm(agent);
  }

  private openNewAgentForm(): void {
    this.selectedAgentId = null;
    this.renderList("");

    this.detailEl.empty();
    const newAgent: Partial<Agent> = { name: "", model: DEFAULT_MODEL, systemPrompt: "" };

    this.renderForm(newAgent as Agent, true);
  }

  private renderForm(agent: Agent, isNew = false): void {
    this.detailEl.empty();

    const form = this.detailEl.createEl("div", { cls: "aichat-agent-form" });

    form.createEl("label", { cls: "aichat-form-label", text: "Name" });
    const nameInput = form.createEl("input", {
      type: "text",
      cls: "aichat-form-input",
      attr: { placeholder: "Agent name" },
    });
    nameInput.value = agent.name;

    form.createEl("label", { cls: "aichat-form-label", text: "Model" });
    const modelInput = form.createEl("input", {
      type: "text",
      cls: "aichat-form-input",
      attr: { placeholder: "e.g. meta-llama/llama-3.1-8b-instruct:free" },
    });
    modelInput.value = agent.model;

    form.createEl("label", { cls: "aichat-form-label", text: "System Prompt" });
    const promptInput = form.createEl("textarea", {
      cls: "aichat-form-textarea",
      attr: { placeholder: "You are a helpful assistant…", rows: "10" },
    });
    promptInput.value = agent.systemPrompt;

    const actions = form.createEl("div", { cls: "aichat-form-actions" });
    const feedback = form.createEl("span", { cls: "aichat-feedback" });

    const saveBtn = actions.createEl("button", {
      cls: "aichat-btn aichat-btn--primary",
      text: isNew ? "Create Agent" : "Save Changes",
    });

    saveBtn.addEventListener("click", async () => {
      const name = nameInput.value.trim();
      const model = modelInput.value.trim();
      const systemPrompt = promptInput.value.trim();

      if (!name || !model || !systemPrompt) {
        feedback.textContent = "All fields are required.";
        feedback.className = "aichat-feedback aichat-feedback--error";
        return;
      }

      if (isNew) {
        const created = await this.agentManager.create({ name, model, systemPrompt });
        this.selectedAgentId = created.id;
      } else {
        await this.agentManager.update(agent.id, { name, model, systemPrompt });
        this.selectedAgentId = agent.id;
      }

      feedback.textContent = isNew ? "Agent created!" : "Saved!";
      feedback.className = "aichat-feedback aichat-feedback--success";
      this.renderList("");
      this.onAgentChange();
      setTimeout(() => { feedback.textContent = ""; }, 2000);
    });

    if (!isNew) {
      const deleteBtn = actions.createEl("button", {
        cls: "aichat-btn aichat-btn--danger",
        text: "Delete",
      });
      deleteBtn.addEventListener("click", async () => {
        await this.agentManager.delete(agent.id);
        this.selectedAgentId = null;
        this.detailEl.empty();
        this.detailEl.createEl("p", {
          cls: "aichat-agents-detail__empty",
          text: "Agent deleted.",
        });
        this.renderList("");
        this.onAgentChange();
      });
    }
  }
}
