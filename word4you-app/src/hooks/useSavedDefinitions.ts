import { useCallback, useEffect, useMemo, useState } from "react";
import { loadSavedEntries } from "../api";
import { parseSavedMdDefinitions } from "../parser";
import type { MdDefinition } from "../types";

export function useSavedDefinitions() {
  const [definitions, setDefinitions] = useState<MdDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const raw = await loadSavedEntries();
      setDefinitions(parseSavedMdDefinitions(raw));
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const definitionMap = useMemo(() => {
    const map = new Map<string, MdDefinition>();
    for (const definition of definitions) {
      map.set(definition.text.toLowerCase(), definition);
    }
    return map;
  }, [definitions]);

  return {
    definitions,
    definitionMap,
    loading,
    error,
    refresh,
  };
}
