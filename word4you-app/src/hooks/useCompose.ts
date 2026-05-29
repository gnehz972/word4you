import { useMemo, useState } from "react";
import { composeWords } from "../api";
import { parseComposedSentence, pickRandomWords } from "../parser";
import type { ComposedSentence, MdDefinition } from "../types";

export function useCompose(definitions: MdDefinition[]) {
  const [result, setResult] = useState<ComposedSentence | null>(null);
  const [currentWords, setCurrentWords] = useState<{ word1: string; word2: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const usableWords = useMemo(
    () => definitions.map((definition) => definition.text).filter((text) => !text.includes(" + ")),
    [definitions],
  );

  const generate = async (options?: { word1?: string; word2?: string; useCurrent?: boolean }) => {
    setError("");
    setLoading(true);
    try {
      let word1 = options?.word1?.trim();
      let word2 = options?.word2?.trim();
      if (options?.useCurrent && currentWords) {
        word1 = currentWords.word1;
        word2 = currentWords.word2;
      }
      if (!word1 || !word2) {
        if (usableWords.length < 2) {
          throw new Error("Need at least two saved words to compose a sentence.");
        }
        [word1, word2] = pickRandomWords(usableWords, 2);
      }

      const raw = await composeWords(word1, word2);
      const parsed = parseComposedSentence(raw, word1, word2);
      if (!parsed) {
        throw new Error("Failed to parse composed sentence output.");
      }
      setCurrentWords({ word1, word2 });
      setResult(parsed);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return {
    result,
    currentWords,
    usableWords,
    loading,
    error,
    generate,
  };
}
