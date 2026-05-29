import { useCallback, useState } from "react";
import { queryWord } from "../api";
import { parseRawMdDefinition } from "../parser";
import type { MdDefinition } from "../types";

export function useDefinitionSearch(savedMap: Map<string, MdDefinition>) {
  const [searchText, setSearchText] = useState("");
  const [aiResult, setAiResult] = useState<MdDefinition | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const search = useCallback(
    async (term: string) => {
      const query = term.trim();
      setSearchText(term);
      setError("");
      if (!query) {
        setAiResult(null);
        return;
      }

      const local = savedMap.get(query.toLowerCase());
      if (local) {
        setAiResult(null);
        return;
      }

      setLoading(true);
      setAiResult(null);
      try {
        const raw = await queryWord(query);
        const parsed = parseRawMdDefinition(raw, query);
        if (!parsed) {
          throw new Error("Failed to parse query response");
        }
        setAiResult(parsed);
      } catch (err) {
        setError(String(err));
      } finally {
        setLoading(false);
      }
    },
    [savedMap],
  );

  const clearAiResult = useCallback(() => {
    setAiResult(null);
  }, []);

  return {
    searchText,
    setSearchText,
    aiResult,
    loading,
    error,
    search,
    clearAiResult,
  };
}
