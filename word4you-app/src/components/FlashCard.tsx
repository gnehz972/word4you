import { flashCardBack, flashCardFront } from "../parser";
import type { FlashCardItem } from "../types";

interface Props {
  card: FlashCardItem;
  isFlipped: boolean;
  onFlip: () => void;
}

export function FlashCard({ card, isFlipped, onFlip }: Props) {
  const backRows = flashCardBack(card);

  return (
    <div className="flash-card">
      <div className={`flash-card-face ${isFlipped ? "back" : "front"}`}>
        {!isFlipped ? (
          <>
            <h3>{card.text}</h3>
            {card.pronunciation && <p className="phonetic">/{card.pronunciation}/</p>}
          </>
        ) : (
          <>
            {backRows.length ? (
              backRows.map((row) => (
                <p className="flash-row" key={row}>
                  {row}
                </p>
              ))
            ) : (
              <p className="flash-row">No extra details available.</p>
            )}
          </>
        )}
      </div>
      <div className="actions-row">
        <button className="secondary" onClick={onFlip} type="button">
          {isFlipped ? "Show front" : "Flip card"}
        </button>
      </div>
      <div className="sr-only">{flashCardFront(card)}</div>
    </div>
  );
}
