import { useState } from "react";
import { Toast, showToast } from "@raycast/api";
import { saveMdDefinitionToVocabulary } from "../services/mdDefinitionService";

export function useMdDefinitionSave(onMdDefinitionSaved?: () => Promise<void>, onAiResultCleared?: () => void) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (content: string) => {
    if (isSaving) return;

    setIsSaving(true);

    try {
      const toast = await showToast({ style: Toast.Style.Animated, title: "Saving..." });
      const result = await saveMdDefinitionToVocabulary(content, (message) => {
        toast.message = message;
      });
      toast.style = result.ok ? Toast.Style.Success : Toast.Style.Failure;
      toast.title = result.ok ? "Entry saved" : "Failed to save entry";
      toast.message = result.ok ? result.warning : result.error;
      if (result.ok) {
        await onMdDefinitionSaved?.();
        onAiResultCleared?.();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isSaving,
    handleSave,
  };
}
