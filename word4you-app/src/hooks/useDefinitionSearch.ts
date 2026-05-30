import { useCallback, useMemo, useState } from "react";
import { queryWord } from "../api";
import { parseRawMdDefinition } from "../parser";
import type { MdDefinition } from "../types";

export function useDefinitionSearch(savedMap: Map<string, MdDefinition>) {
  const [searchText, setSearchText] = useState("");
  const [aiResult, setAiResult] = useState<MdDefinition | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastQueriedText, setLastQueriedText] = useState("");

  const matchedSavedDefinition = useMemo(() => {
    const key = searchText.trim().toLowerCase();
    if (!key) return null;
    return savedMap.get(key) ?? null;
  }, [savedMap, searchText]);

  const hasFreshResult = useMemo(() => {
    const current = searchText.trim().toLowerCase();
    const last = lastQueriedText.trim().toLowerCase();
    return Boolean(aiResult && current && current === last);
  }, [aiResult, lastQueriedText, searchText]);

  const setInputText = useCallback((value: string) => {
    setSearchText(value);
    setAiResult(null);
    setError("");
    setLastQueriedText("");
  }, []);

  const search = useCallback(
    async (term: string) => {
      const query = term.trim();
      setSearchText(term);
      setError("");
      if (!query) {
        setAiResult(null);
        setLastQueriedText("");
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
        setLastQueriedText(query);
      } catch (err) {
        setError(String(err));
        setLastQueriedText("");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const clearAiResult = useCallback(() => {
    setAiResult(null);
    setLastQueriedText("");
  }, []);

  return {
    searchText,
    setSearchText: setInputText,
    aiResult,
    matchedSavedDefinition,
    lastQueriedText,
    hasFreshResult,
    loading,
    error,
    search,
    clearAiResult,
  };
}
