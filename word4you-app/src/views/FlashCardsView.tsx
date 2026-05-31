import { FlashCard } from "../components/FlashCard";
import type { FlashCardItem, FlashGroupSession } from "../types";

interface Props {
  hasCards: boolean;
  currentCard: FlashCardItem | null;
  isFlipped: boolean;
  session: FlashGroupSession;
  canGoNextGroup: boolean;
  onFlip: () => void;
  onMarkKnown: () => void;
  onMarkUnknown: () => void;
  onNextGroup: () => void;
  onRestartGroup: () => void;
}

export function FlashCardsView({
  hasCards,
  currentCard,
  isFlipped,
  session,
  canGoNextGroup,
  onFlip,
  onMarkKnown,
  onMarkUnknown,
  onNextGroup,
  onRestartGroup,
}: Props) {
  if (!hasCards) {
    return (
      <section className="page-section">
        <div className="section-header">
          <h2>Flash Cards</h2>
        </div>
        <div className="empty-panel">
          No saved words yet. Save words in Learn or Library first to start flash-card practice.
        </div>
      </section>
    );
  }

  return (
    <section className="page-section flashcards-section">
      <div className="section-header">
        <h2>Flash Cards</h2>
        <div className="flash-header-actions">
          <button className="secondary" onClick={onRestartGroup} type="button">
            Restart group
          </button>
          <button disabled={!canGoNextGroup} onClick={onNextGroup} type="button">
            Next group
          </button>
        </div>
      </div>
      <div className="flash-meta">
        <span>
          Group {session.groupIndex + 1} / {session.groupCount}
        </span>
        <span>
          Card {session.cardIndex + 1} / {session.groupSize}
        </span>
        <span>Known: {session.knownCount}</span>
        <span>Unknown: {session.unknownCount}</span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            width: `${session.groupSize ? ((session.knownCount + session.unknownCount) / session.groupSize) * 100 : 0}%`,
          }}
        />
      </div>

      <div className="flash-card-stage">
        {currentCard ? (
          <FlashCard card={currentCard} isFlipped={isFlipped} onFlip={onFlip} />
        ) : (
          <div className="empty-panel">No card available in this group.</div>
        )}
      </div>

      <div className="actions-row flash-bottom-actions">
        <button className="danger" onClick={onMarkUnknown} type="button">
          Mark unknown
        </button>
        <button onClick={onMarkKnown} type="button">
          Mark known
        </button>
      </div>

      {session.completed && !canGoNextGroup && <p className="hint">Final group completed. Great job.</p>}
    </section>
  );
}
