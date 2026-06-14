import { Agent } from "../../types";

export class AgentDropdown {
  private containerEl: HTMLElement;
  private agents: Agent[] = [];
  private activeAgentId: string = "";
  private onSelect: (agent: Agent) => void;

  private triggerEl!: HTMLElement;
  private popoverEl!: HTMLElement;
  private searchEl!: HTMLInputElement;
  private listEl!: HTMLElement;
  private isOpen = false;
  private focusedIndex = -1;

  constructor(
    containerEl: HTMLElement,
    onSelect: (agent: Agent) => void
  ) {
    this.containerEl = containerEl;
    this.onSelect = onSelect;
    this.render();
  }

  setAgents(agents: Agent[], activeId: string): void {
    this.agents = agents;
    this.activeAgentId = activeId;
    this.updateTriggerLabel();
  }

  private render(): void {
    this.triggerEl = this.containerEl.createEl("button", {
      cls: "aichat-agent-trigger",
    });
    this.triggerEl.setAttribute("aria-haspopup", "listbox");
    this.triggerEl.setAttribute("aria-expanded", "false");

    const labelEl = this.triggerEl.createEl("span", { cls: "aichat-agent-trigger__label" });
    labelEl.textContent = "Select agent";

    this.triggerEl.createEl("span", { cls: "aichat-agent-trigger__chevron", text: "⌄" });

    this.popoverEl = this.containerEl.createEl("div", { cls: "aichat-agent-popover" });
    this.popoverEl.setAttribute("role", "listbox");
    this.popoverEl.hide();

    const searchWrapper = this.popoverEl.createEl("div", { cls: "aichat-agent-popover__search-wrap" });
    this.searchEl = searchWrapper.createEl("input", {
      type: "text",
      placeholder: "Search agents…",
      cls: "aichat-agent-popover__search",
    });

    this.listEl = this.popoverEl.createEl("div", { cls: "aichat-agent-popover__list" });

    this.triggerEl.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });

    this.searchEl.addEventListener("input", () => {
      this.focusedIndex = -1;
      this.renderList(this.searchEl.value);
    });

    this.searchEl.addEventListener("keydown", (e) => {
      this.handleKeydown(e);
    });

    document.addEventListener("click", (e) => {
      if (!this.containerEl.contains(e.target as Node)) {
        this.close();
      }
    });
  }

  private updateTriggerLabel(): void {
    const label = this.triggerEl.querySelector(".aichat-agent-trigger__label");
    if (!label) return;
    const active = this.agents.find((a) => a.id === this.activeAgentId);
    label.textContent = active?.name ?? "Select agent";
  }

  private toggle(): void {
    this.isOpen ? this.close() : this.open();
  }

  private open(): void {
    this.isOpen = true;
    this.popoverEl.show();
    this.triggerEl.setAttribute("aria-expanded", "true");
    this.searchEl.value = "";
    this.focusedIndex = -1;
    this.renderList("");
    this.searchEl.focus();
  }

  private close(): void {
    this.isOpen = false;
    this.popoverEl.hide();
    this.triggerEl.setAttribute("aria-expanded", "false");
  }

  private renderList(query: string): void {
    const lower = query.toLowerCase();
    const filtered = this.agents.filter(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        a.model.toLowerCase().includes(lower)
    );

    this.listEl.empty();

    if (filtered.length === 0) {
      this.listEl.createEl("div", {
        cls: "aichat-agent-popover__empty",
        text: "No agents found.",
      });
      return;
    }

    filtered.forEach((agent, idx) => {
      const item = this.listEl.createEl("div", {
        cls: "aichat-agent-popover__item",
      });
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(agent.id === this.activeAgentId));
      if (agent.id === this.activeAgentId) item.addClass("is-active");
      if (idx === this.focusedIndex) item.addClass("is-focused");

      item.createEl("span", { cls: "aichat-agent-popover__name", text: agent.name });
      item.createEl("span", { cls: "aichat-agent-popover__model", text: agent.model });

      item.addEventListener("click", () => {
        this.selectAgent(agent);
      });
    });
  }

  private selectAgent(agent: Agent): void {
    this.activeAgentId = agent.id;
    this.updateTriggerLabel();
    this.close();
    this.onSelect(agent);
  }

  private handleKeydown(e: KeyboardEvent): void {
    const lower = this.searchEl.value.toLowerCase();
    const filtered = this.agents.filter(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        a.model.toLowerCase().includes(lower)
    );

    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.focusedIndex = Math.min(this.focusedIndex + 1, filtered.length - 1);
      this.renderList(this.searchEl.value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.focusedIndex = Math.max(this.focusedIndex - 1, 0);
      this.renderList(this.searchEl.value);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (this.focusedIndex >= 0 && filtered[this.focusedIndex]) {
        this.selectAgent(filtered[this.focusedIndex]);
      }
    } else if (e.key === "Escape") {
      this.close();
    }
  }

  destroy(): void {
    this.containerEl.empty();
  }
}
