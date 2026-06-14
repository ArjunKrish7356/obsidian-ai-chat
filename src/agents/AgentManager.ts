import { Agent } from "../types";
import { PluginStore } from "../store/PluginStore";
import { AGENT_BUILDER, GENERAL_CHAT } from "./defaults";
import { GENERAL_CHAT_ID } from "../constants";

const BUILT_INS: Agent[] = [GENERAL_CHAT, AGENT_BUILDER];
const BUILT_IN_IDS = new Set(BUILT_INS.map((a) => a.id));

export class AgentManager {
  constructor(private store: PluginStore) {}

  getAll(): Agent[] {
    const user = this.store.getAgents().filter((a) => !BUILT_IN_IDS.has(a.id));
    return [...BUILT_INS, ...user];
  }

  getById(id: string): Agent | undefined {
    const builtIn = BUILT_INS.find((a) => a.id === id);
    if (builtIn) return builtIn;
    return this.store.getAgent(id);
  }

  async create(data: Omit<Agent, "id" | "createdAt">): Promise<Agent> {
    const agent: Agent = {
      ...data,
      id: `agent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    const agents = this.store.getAgents();
    await this.store.setAgents([...agents, agent]);
    return agent;
  }

  async update(id: string, data: Partial<Omit<Agent, "id" | "createdAt" | "isBuiltIn">>): Promise<void> {
    if (BUILT_IN_IDS.has(id)) return;
    const agents = this.store.getAgents().map((a) => (a.id === id ? { ...a, ...data } : a));
    await this.store.setAgents(agents);
  }

  async delete(id: string): Promise<void> {
    if (BUILT_IN_IDS.has(id)) return;
    const agents = this.store.getAgents().filter((a) => a.id !== id);
    await this.store.setAgents(agents);
    if (this.store.getActiveAgentId() === id) {
      await this.store.setActiveAgentId(GENERAL_CHAT_ID);
    }
  }
}
