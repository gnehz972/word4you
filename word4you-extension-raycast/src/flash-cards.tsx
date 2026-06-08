import {
  Detail,
  ActionPanel,
  Action,
  Icon,
  openExtensionPreferences,
  popToRoot,
  getPreferenceValues,
} from "@raycast/api";
import { useState, useEffect } from "react";
import { useCliSetup } from "./hooks/useCliSetup";
import { useSavedMdDefinitions } from "./hooks/useSavedMdDefinitions";
import { useMdDefinitionDelete } from "./hooks/useMdDefinitionDelete";
import { isProviderConfigured, Preferences } from "./config";
import { MdDefinition } from "./types";

function getRandomCards(definitions: MdDefinition[], count = 10): MdDefinition[] {
  const shuffled = [...definitions].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

export default function FlashCardsCommand() {
  const { cliInstalled } = useCliSetup();
  const { savedMdDefinitions, isLoadingSaved, loadSavedMdDefinitions } = useSavedMdDefinitions();

  const [cards, setCards] = useState<MdDefinition[]>([]);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShimmering, setIsShimmering] = useState(false);

  // Load random 10 cards once definitions are fetched
  useEffect(() => {
    if (!isLoadingSaved && savedMdDefinitions.length > 0 && !hasInitialized) {
      setCards(getRandomCards(savedMdDefinitions));
      setCurrentIndex(0);
      setIsFlipped(false);
      setHasInitialized(true);
    }
  }, [isLoadingSaved, savedMdDefinitions, hasInitialized]);

  const { handleDelete } = useMdDefinitionDelete(async () => {
    setCards((prevCards) => {
      const updated = prevCards.filter((_, idx) => idx !== currentIndex);
      if (currentIndex >= updated.length && currentIndex > 0) {
        setCurrentIndex(updated.length - 1);
      }
      setIsFlipped(false);
      return updated;
    });
    await loadSavedMdDefinitions();
  });

  // Action Panel triggers
  const handleFlip = () => {
    setIsShimmering(true);
    setTimeout(() => {
      setIsFlipped((prev) => !prev);
      setIsShimmering(false);
    }, 450);
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setIsShimmering(true);
      setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
        setIsFlipped(false);
        setIsShimmering(false);
      }, 450);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setIsShimmering(true);
      setTimeout(() => {
        setCurrentIndex((prev) => prev - 1);
        setIsFlipped(false);
        setIsShimmering(false);
      }, 450);
    }
  };

  const handleReshuffle = () => {
    setIsShimmering(true);
    setTimeout(() => {
      setCards(getRandomCards(savedMdDefinitions));
      setCurrentIndex(0);
      setIsFlipped(false);
      setIsShimmering(false);
    }, 450);
  };

  // 1. Setup check
  if (!isProviderConfigured()) {
    const preferences = getPreferenceValues<Preferences>();
    const provider = preferences.aiProvider || "gemini";
    let message = "Please configure your AI provider and API key in extension preferences";
    if (provider === "gemini" && !preferences.geminiApiKey) {
      message = "Please enter your Gemini API key in the extension preferences.";
    } else if (provider === "qwen" && !preferences.qwenApiKey) {
      message = "Please enter your Qwen API key in the extension preferences.";
    }

    return (
      <Detail
        markdown={`# Configuration Required\n\n${message}`}
        actions={
          <ActionPanel>
            <Action
              title="Open Extension Preferences"
              icon={Icon.Gear}
              onAction={async () => {
                await openExtensionPreferences();
                await popToRoot();
              }}
            />
          </ActionPanel>
        }
      />
    );
  }

  // 2. CLI installed check
  if (cliInstalled === undefined) {
    return <Detail isLoading={true} markdown="" />;
  }

  if (!cliInstalled) {
    return (
      <Detail
        markdown="# Word4You CLI Not Found\n\nThe Word4You CLI tool needs to be downloaded."
        actions={
          <ActionPanel>
            <Action title="Open Extension Preferences" icon={Icon.Gear} onAction={openExtensionPreferences} />
          </ActionPanel>
        }
      />
    );
  }

  // 3. Definitions loading check
  if (isLoadingSaved) {
    return <Detail isLoading={true} markdown="" />;
  }

  // 4. Empty check
  if (savedMdDefinitions.length === 0) {
    return (
      <Detail markdown="# No Saved Words Found\n\nPlease learn and save some words/phrases first before using Flash Cards." />
    );
  }

  // 5. Card initialization check
  if (!hasInitialized || cards.length === 0) {
    return <Detail isLoading={true} markdown="" />;
  }

  const currentCard = cards[currentIndex];

  // Markdown templates
  const frontMarkdown = `# ${currentCard.text}`;

  const backMarkdown = `# ${currentCard.text}
${currentCard.pronunciation ? `\n*/${currentCard.pronunciation}/*` : ""}
${currentCard.definition ? `\n*${currentCard.definition}*` : ""}
${currentCard.chinese ? `\n*${currentCard.chinese}*` : ""}
${currentCard.example_en ? `\n> _${currentCard.example_en}_` : ""}
${currentCard.example_zh ? `\n> _${currentCard.example_zh}_` : ""}
${currentCard.tip ? `\n💡*${currentCard.tip}*` : ""}
`;

  return (
    <Detail
      isLoading={isShimmering}
      markdown={isFlipped ? backMarkdown : frontMarkdown}
      navigationTitle={`Flash Cards (${currentIndex + 1}/${cards.length})`}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Progress" text={`${currentIndex + 1} / ${cards.length}`} />
          {currentCard.tip && <Detail.Metadata.Label title="Hint" text={currentCard.tip.replace(/\n/g, " ")} />}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          <Action
            title={isFlipped ? "Show Question" : "Reveal Answer"}
            icon={isFlipped ? Icon.EyeDisabled : Icon.Eye}
            onAction={handleFlip}
          />
          {currentIndex < cards.length - 1 && (
            <Action
              title="Next Card"
              icon={Icon.ArrowRight}
              onAction={handleNext}
              shortcut={{ modifiers: ["cmd"], key: "arrowRight" }}
            />
          )}
          {currentIndex > 0 && (
            <Action
              title="Previous Card"
              icon={Icon.ArrowLeft}
              onAction={handlePrev}
              shortcut={{ modifiers: ["cmd"], key: "arrowLeft" }}
            />
          )}
          <Action
            title="Reshuffle Deck"
            icon={Icon.Shuffle}
            onAction={handleReshuffle}
            shortcut={{ modifiers: ["cmd"], key: "r" }}
          />
          <Action
            title="Delete Word"
            icon={Icon.Trash}
            style={Action.Style.Destructive}
            onAction={() => handleDelete(currentCard.timestamp)}
            shortcut={{ modifiers: ["cmd"], key: "backspace" }}
          />
        </ActionPanel>
      }
    />
  );
}
