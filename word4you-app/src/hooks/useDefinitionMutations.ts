import { useState } from "react";
import { deleteEntry, queryWord, saveEntry, updateEntry } from "../api";
import { parseRawMdDefinition } from "../parser";

export function useDefinitionMutations(onAfterChange: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const save = async (content: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await saveEntry(content);
      setMessage(result || "Saved entry.");
      await onAfterChange();
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const remove = async (timestamp: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await deleteEntry(timestamp);
      setMessage(result || "Deleted entry.");
      await onAfterChange();
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const refreshAndUpdate = async (text: string, timestamp: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const raw = await queryWord(text);
      const parsed = parseRawMdDefinition(raw, text);
      if (!parsed) {
        throw new Error("Failed to parse updated content.");
      }
      const result = await updateEntry(timestamp, parsed.raw_output);
      setMessage(result || "Updated entry.");
      await onAfterChange();
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const updateWithContent = async (timestamp: string, content: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await updateEntry(timestamp, content);
      setMessage(result || "Updated entry.");
      await onAfterChange();
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    message,
    save,
    remove,
    updateWithContent,
    refreshAndUpdate,
  };
}
