import { invoke } from "@tauri-apps/api/core";
import { buildComposedSentenceMarkdown } from "./parser";
import type { AppSettings, ComposedSentence, ImportExportResult, ImportMode, ImportPreview, MdDefinition } from "./types";

interface CliDefinition {
  text: string;
  translation: string;
  markdown: string;
  pronunciation: string | null;
  definition: string | null;
  example_en: string | null;
  example_zh: string | null;
  tip: string | null;
}

export interface NotebookChange {
  git: { status: "disabled" | "committed" | "synced" } | { status: "failed"; warning: string };
}

export async function loadConfig(): Promise<AppSettings> {
  return invoke<AppSettings>("load_config");
}

export async function saveConfig(config: AppSettings): Promise<void> {
  await invoke("save_config", { config });
}

export async function queryWord(text: string): Promise<MdDefinition> {
  const result = await invoke<CliDefinition>("query_word", { text });
  return {
    text: result.text,
    chinese: result.translation,
    raw_output: result.markdown,
    timestamp: "",
    pronunciation: result.pronunciation ?? "",
    definition: result.definition ?? "",
    example_en: result.example_en ?? "",
    example_zh: result.example_zh ?? "",
    tip: result.tip ?? "",
  };
}

export async function saveEntry(content: string): Promise<NotebookChange> {
  return invoke<NotebookChange>("save_entry", { content });
}

export async function deleteEntry(timestamp: string): Promise<NotebookChange> {
  return invoke<NotebookChange>("delete_entry", { timestamp });
}

export async function updateEntry(timestamp: string, content: string): Promise<NotebookChange> {
  return invoke<NotebookChange>("update_entry", { timestamp, content });
}

export async function composeWords(word1: string, word2: string): Promise<ComposedSentence> {
  const result = await invoke<Omit<ComposedSentence, "raw_output">>("compose_words", { word1, word2 });
  return { ...result, raw_output: buildComposedSentenceMarkdown(result) };
}

export async function testConnection(): Promise<boolean> {
  return invoke<boolean>("test_connection");
}

export async function getNotebookPath(): Promise<string> {
  return invoke<string>("get_notebook_path");
}

export async function loadSavedEntries(): Promise<string> {
  return invoke<string>("load_saved_entries");
}

export async function previewImport(sourcePath: string): Promise<ImportPreview> {
  return invoke<ImportPreview>("preview_import", { sourcePath });
}

export async function exportNotebook(destinationPath: string): Promise<ImportExportResult> {
  return invoke<ImportExportResult>("export_notebook", { destinationPath });
}

export async function importNotebook(sourcePath: string, mode: ImportMode): Promise<ImportExportResult> {
  return invoke<ImportExportResult>("import_notebook", { sourcePath, mode });
}
