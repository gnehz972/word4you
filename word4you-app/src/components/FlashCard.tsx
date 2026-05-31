import type { KeyboardEvent } from "react";
import { flashCardFront } from "../parser";
import type { FlashCardItem } from "../types";
import { buildDefinitionMarkdown, renderMarkdown, stripLeadingHeading } from "./markdownRendering";

interface Props {
  card: FlashCardItem;
  isFlipped: boolean;
  onFlip: () => void;
}

export function FlashCard({ card, isFlipped, onFlip }: Props) {
  const sourceMarkdown = card.raw_output?.trim()
    ? card.raw_output
    : buildDefinitionMarkdown({
        text: card.text,
        pronunciation: card.pronunciation,
        definition: card.definition,
        chinese: card.chinese,
        example_en: card.example_en,
        example_zh: card.example_zh,
        tip: card.tip,
      });
  const backMarkdown = stripLeadingHeading(sourceMarkdown);
  const backContent = renderMarkdown(backMarkdown);
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFlip();
    }
  };

  return (
    <div className="flash-card">
      <div
        aria-label={isFlipped ? "Flash card back. Press Enter or Space to show front." : "Flash card front. Press Enter or Space to show back."}
        aria-pressed={isFlipped}
        className={`flash-card-scene ${isFlipped ? "is-flipped" : ""}`}
        onClick={onFlip}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
      >
        <div className="flash-card-inner">
          <div className="flash-card-face front">
            <h3>{card.text}</h3>
            {card.pronunciation && <p className="phonetic">/{card.pronunciation}/</p>}
            <p className="flash-cta">Click to flip</p>
          </div>
          <div className="flash-card-face back">
            {backContent.length ? (
              <div className="details-markdown flash-card-back-markdown">
                <h2 className="md-h2">{card.text}</h2>
                {backContent}
              </div>
            ) : (
              <div className="details-markdown flash-card-back-markdown">
                <h2 className="md-h2">{card.text}</h2>
                <p className="md-p">No extra details available.</p>
              </div>
            )}
            <p className="flash-cta">Click to flip back</p>
          </div>
        </div>
      </div>
      <div className="sr-only">{flashCardFront(card)}</div>
    </div>
  );
}
