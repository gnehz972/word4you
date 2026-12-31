import type { MdDefinition } from "../types";

type GitOutcome = { status: "disabled" | "committed" | "synced" } | { status: "failed"; warning: string };

export interface NotebookChange {
  git: GitOutcome;
}

export interface ComposedSentence {
  english: string;
  chinese: string;
  word1: string;
  word2: string;
}

interface CommandData {
  query: MdDefinition;
  compose: ComposedSentence;
  save: NotebookChange;
  delete: NotebookChange;
  update: NotebookChange;
}

export type CliCommand = keyof CommandData;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionalText(value: unknown): value is string | null {
  return value === null || isText(value);
}

type Decoders = { [K in CliCommand]: (data: unknown) => CommandData[K] };

const decode: Decoders = {
  query(data) {
    if (
      !isRecord(data) ||
      !isText(data.text) ||
      !isText(data.translation) ||
      !isText(data.markdown) ||
      (data.kind !== "word" && data.kind !== "phrase" && data.kind !== "sentence") ||
      !isOptionalText(data.definition) ||
      (data.kind !== "sentence" && !data.definition) ||
      !isOptionalText(data.pronunciation) ||
      !isOptionalText(data.example_en) ||
      !isOptionalText(data.example_zh) ||
      !isOptionalText(data.tip)
    ) {
      throw new Error("Word4You CLI returned an invalid definition.");
    }
    return {
      text: data.text,
      chinese: data.translation,
      raw_output: data.markdown,
      timestamp: "",
      definition: data.definition ?? "",
      pronunciation: data.pronunciation ?? "",
      example_en: data.example_en ?? "",
      example_zh: data.example_zh ?? "",
      tip: data.tip ?? "",
    };
  },
  compose(data) {
    if (
      !isRecord(data) ||
      !isText(data.word1) ||
      !isText(data.word2) ||
      !isText(data.english) ||
      !isText(data.chinese)
    ) {
      throw new Error("Word4You CLI returned an invalid composition.");
    }
    return { word1: data.word1, word2: data.word2, english: data.english, chinese: data.chinese };
  },
  save: decodeChange,
  delete: decodeChange,
  update: decodeChange,
};

function decodeChange(data: unknown): NotebookChange {
  if (isRecord(data) && isRecord(data.git)) {
    const { status, warning } = data.git;
    if (status === "disabled" || status === "committed" || status === "synced") {
      return { git: { status } };
    }
    if (status === "failed" && isText(warning)) {
      return { git: { status, warning } };
    }
  }
  throw new Error("Word4You CLI returned an invalid notebook outcome.");
}

export function decodeCliReply<K extends CliCommand>(command: K, stdout: string, exitCode: number): CommandData[K] {
  let reply: unknown;
  try {
    reply = JSON.parse(stdout);
  } catch {
    throw new Error("Word4You CLI did not return JSON. Check that the matching CLI release is installed.");
  }

  if (!isRecord(reply) || reply.version !== 1 || reply.command !== command) {
    throw new Error("Word4You CLI returned a mismatched reply. Check that the matching CLI release is installed.");
  }
  if (reply.ok === true && exitCode === 0 && !("error" in reply)) {
    return decode[command](reply.data);
  }
  if (
    reply.ok === false &&
    exitCode === 1 &&
    !("data" in reply) &&
    isRecord(reply.error) &&
    isText(reply.error.code) &&
    isText(reply.error.message)
  ) {
    throw new Error(reply.error.message);
  }
  throw new Error("Word4You CLI returned an invalid reply or exit status.");
}
