export interface MdDefinition {
  text: string;
  pronunciation: string;
  definition: string;
  chinese: string;
  example_en: string;
  example_zh: string;
  tip: string;
  raw_output: string;
  timestamp: string;
}

export interface ComposedSentence {
  english: string;
  chinese: string;
  word1: string;
  word2: string;
  raw_output: string;
}

export interface FlashCardItem {
  id: string;
  text: string;
  pronunciation: string;
  definition: string;
  chinese: string;
  example_en: string;
  example_zh: string;
  tip: string;
  raw_output: string;
}

export interface FlashGroupSession {
  groupIndex: number;
  groupCount: number;
  groupSize: number;
  cardIndex: number;
  knownCount: number;
  unknownCount: number;
  unknownWords: string[];
  totalCards: number;
  totalKnown: number;
  totalUnknown: number;
  allWordsKnown: boolean;
  completed: boolean;
}

export interface ImportPreview {
  sourceEntries: number;
  existingEntries: number;
  wouldAddEntries: number;
  wouldSkipEntries: number;
}

export interface ImportExportResult {
  mode: string;
  sourceEntries: number;
  affectedEntries: number;
  skippedEntries: number;
  notebookPath: string;
}

export type ImportMode = "replace" | "merge";

export interface AppSettings {
  aiProvider: string;
  geminiApiKey: string;
  geminiModelName: string;
  qwenApiKey: string;
  qwenModelName: string;
  vocabularyBaseDir: string;
  gitEnabled: boolean;
  gitRemoteUrl: string;
}
