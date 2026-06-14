export interface Agent {
  id: string;
  name: string;
  systemPrompt: string;
  model: string;
  createdAt: number;
  isBuiltIn?: boolean;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface ChatSession {
  agentId: string;
  messages: Message[];
}

export interface PluginSettings {
  agents: Agent[];
  activeAgentId: string;
  openRouterKey: string;
}
