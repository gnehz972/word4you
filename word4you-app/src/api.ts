import { invoke } from "@tauri-apps/api/core";
import type { AppSettings, ImportExportResult, ImportMode, ImportPreview } from "./types";

export async function loadConfig(): Promise<AppSettings> {
  return invoke<AppSettings>("load_config");
}

export async function saveConfig(config: AppSettings): Promise<void> {
  await invoke("save_config", { config });
}

export async function queryWord(text: string): Promise<string> {
  return invoke<string>("query_word", { text });
}

export async function saveEntry(content: string): Promise<string> {
  return invoke<string>("save_entry", { content });
}

export async function deleteEntry(timestamp: string): Promise<string> {
  return invoke<string>("delete_entry", { timestamp });
}

export async function updateEntry(timestamp: string, content: string): Promise<string> {
  return invoke<string>("update_entry", { timestamp, content });
}

export async function composeWords(word1: string, word2: string): Promise<string> {
  return invoke<string>("compose_words", { word1, word2 });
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
