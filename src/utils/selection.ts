import { App, MarkdownView } from "obsidian";

export function getSelectedText(app: App): string | null {
  const view = app.workspace.getActiveViewOfType(MarkdownView);
  if (!view) return null;
  const selection = view.editor.getSelection();
  return selection.trim() || null;
}
