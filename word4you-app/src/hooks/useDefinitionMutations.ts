import { useState } from "react";
import { deleteEntry, saveEntry, updateEntry, type NotebookChange } from "../api";

export function useDefinitionMutations(onAfterChange: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const change = async (run: () => Promise<NotebookChange>, successMessage: string) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { git } = await run();
      setMessage(git.status === "failed" ? git.warning : successMessage);
      try {
        await onAfterChange();
      } catch (err) {
        setError(`Notebook changed, but refreshing it failed: ${String(err)}`);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    message,
    save: (content: string, message = "Saved entry.") => change(() => saveEntry(content), message),
    remove: (timestamp: string) => change(() => deleteEntry(timestamp), "Deleted entry."),
    updateWithContent: (timestamp: string, content: string) =>
      change(() => updateEntry(timestamp, content), "Updated entry from fresh query."),
  };
}
