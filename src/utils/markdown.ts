import { App, MarkdownRenderer, Component } from "obsidian";

export async function renderMarkdown(
  content: string,
  containerEl: HTMLElement,
  app: App,
  component: Component
): Promise<void> {
  containerEl.empty();
  await MarkdownRenderer.render(app, content, containerEl, "", component);
}
