export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamChunk {
  choices: Array<{
    delta: {
      content?: string;
    };
    finish_reason: string | null;
  }>;
}
