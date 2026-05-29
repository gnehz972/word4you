import { invoke } from "@tauri-apps/api/core";
import type { AppSettings } from "./types";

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
