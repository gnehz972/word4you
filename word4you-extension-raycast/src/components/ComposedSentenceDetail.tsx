import { Detail, ActionPanel, Action, Icon, showToast, Toast } from "@raycast/api";
import { ComposedSentence } from "../services/cliContract";
import { saveMdDefinitionToVocabulary } from "../services/mdDefinitionService";

interface ComposedSentenceDetailProps {
  composedSentence: ComposedSentence;
  onRegenerate: () => void;
  onGenerateNewWords: () => void;
  onSaved: () => Promise<void>;
}

export function ComposedSentenceDetail({
  composedSentence,
  onRegenerate,
  onGenerateNewWords,
  onSaved,
}: ComposedSentenceDetailProps) {
  const markdown = `
# ${composedSentence.word1} + ${composedSentence.word2}

> _${composedSentence.english}_

> _${composedSentence.chinese}_
`;

  const handleSave = async () => {
    const content = `## ${composedSentence.word1} + ${composedSentence.word2}

- ${composedSentence.english}

- ${composedSentence.chinese}`;

    const toast = await showToast({
      style: Toast.Style.Animated,
      title: "Saving sentence...",
    });

    const result = await saveMdDefinitionToVocabulary(content, (message) => {
      toast.message = message;
    });
    toast.style = result.ok ? Toast.Style.Success : Toast.Style.Failure;
    toast.title = result.ok ? "Sentence saved!" : "Failed to save sentence";
    toast.message = result.ok ? result.warning : result.error;
    if (result.ok) await onSaved();
  };

  return (
    <Detail
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action
            title="Save Sentence"
            icon={Icon.SaveDocument}
            onAction={handleSave}
            shortcut={{ modifiers: ["cmd"], key: "s" }}
          />
          <Action
            title="Regenerate Sentence"
            icon={Icon.RotateClockwise}
            onAction={onRegenerate}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
          />
          <Action
            title="Generate with New Words"
            icon={Icon.Shuffle}
            onAction={onGenerateNewWords}
            shortcut={{ modifiers: ["cmd", "shift"], key: "r" }}
          />
          <Action.CopyToClipboard
            title="Copy English Sentence"
            content={composedSentence.english}
            shortcut={{ modifiers: ["cmd"], key: "c" }}
          />
          <Action.CopyToClipboard
            title="Copy Chinese Translation"
            content={composedSentence.chinese}
            shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
          />
        </ActionPanel>
      }
    />
  );
}
