import { useMemo, useState } from "react";
import { composeWords } from "../api";
import { pickRandomWords } from "../parser";
import type { ComposedSentence, MdDefinition } from "../types";

export function useCompose(definitions: MdDefinition[]) {
  const [result, setResult] = useState<ComposedSentence | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const usableWords = useMemo(
    () => definitions.map((definition) => definition.text).filter((text) => !text.includes(" + ")),
    [definitions],
  );

  const pickRandomInputWords = () => {
    setError("");
    if (usableWords.length < 2) {
      setError("Need at least two saved words to pick random words.");
      return null;
    }
    const [word1, word2] = pickRandomWords(usableWords, 2);
    return { word1, word2 };
  };

  const generate = async (options?: { word1?: string; word2?: string }) => {
    setError("");
    setLoading(true);
    try {
      const inputWord1 = options?.word1?.trim() ?? "";
      const inputWord2 = options?.word2?.trim() ?? "";
      if (!inputWord1 || !inputWord2) {
        throw new Error("Please enter both Word 1 and Word 2.");
      }

      setResult(await composeWords(inputWord1, inputWord2));
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return {
    result,
    usableWords,
    loading,
    error,
    pickRandomInputWords,
    generate,
  };
}
