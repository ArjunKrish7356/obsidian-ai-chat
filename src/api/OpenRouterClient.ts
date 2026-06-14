import { requestUrl } from "obsidian";
import { OpenRouterMessage, StreamChunk } from "./types";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

// OpenRouter uses these for app attribution. HTTP-Referer must be a valid URL.
const ATTRIBUTION_HEADERS = {
  "HTTP-Referer": "https://obsidian.md",
  "X-Title": "Obsidian AI Chat",
};

export class OpenRouterClient {
  private currentController: AbortController | null = null;

  abort(): void {
    if (this.currentController) {
      this.currentController.abort();
      this.currentController = null;
    }
  }

  async streamChat(
    messages: OpenRouterMessage[],
    model: string,
    apiKey: string,
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (err: string) => void
  ): Promise<void> {
    this.abort();
    this.currentController = new AbortController();

    try {
      const response = await fetch(OPENROUTER_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...ATTRIBUTION_HEADERS,
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
        }),
        signal: this.currentController.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        onError(this.parseError(response.status, errText));
        return;
      }

      if (!response.body) {
        onError("No response body from API.");
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const data = trimmed.slice(5).trim();
          if (data === "[DONE]") {
            onDone();
            this.currentController = null;
            return;
          }
          try {
            const chunk: StreamChunk = JSON.parse(data);
            const text = chunk.choices?.[0]?.delta?.content;
            if (text) onChunk(text);
          } catch {
            // malformed chunk — skip
          }
        }
      }

      onDone();
      this.currentController = null;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;

      // Native fetch is subject to CORS in Obsidian's renderer and may fail with
      // a generic TypeError ("Failed to fetch"). Fall back to Obsidian's
      // requestUrl, which bypasses CORS but cannot stream.
      await this.requestNonStreaming(messages, model, apiKey, onChunk, onDone, onError);
    }
  }

  /** Non-streaming fallback using Obsidian's requestUrl (no CORS restrictions). */
  private async requestNonStreaming(
    messages: OpenRouterMessage[],
    model: string,
    apiKey: string,
    onChunk: (text: string) => void,
    onDone: () => void,
    onError: (err: string) => void
  ): Promise<void> {
    try {
      const res = await requestUrl({
        url: OPENROUTER_API_URL,
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...ATTRIBUTION_HEADERS,
        },
        body: JSON.stringify({ model, messages, stream: false }),
        throw: false,
      });

      if (res.status < 200 || res.status >= 300) {
        onError(this.parseError(res.status, res.text));
        return;
      }

      const content: string = res.json?.choices?.[0]?.message?.content ?? "";
      if (content) onChunk(content);
      onDone();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      this.currentController = null;
    }
  }

  private parseError(status: number, body: string): string {
    let message = `API error ${status}`;
    try {
      const parsed = JSON.parse(body);
      message = parsed?.error?.message ?? message;
    } catch {
      // use default message
    }
    return message;
  }
}
