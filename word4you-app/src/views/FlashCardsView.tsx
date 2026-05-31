import { FlashCard } from "../components/FlashCard";
import type { FlashCardItem, FlashGroupSession } from "../types";

const FIREWORK_SPARKS = [0, 1, 2, 3, 4, 5, 6, 7];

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

  const completionRate = session.groupSize
    ? Math.round((session.knownCount / session.groupSize) * 100)
    : 0;
  const isFinalGroupDone = session.completed && !canGoNextGroup;
  const showCongratsPage = session.completed && session.unknownCount === 0;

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
        {showCongratsPage ? (
          <div className="flash-congrats-page">
            <div aria-hidden="true" className="flash-congrats-celebration">
              <span className="firework firework-1">
                {FIREWORK_SPARKS.map((spark) => (
                  <span className="spark" key={`fw-1-${spark}`} />
                ))}
              </span>
              <span className="firework firework-2">
                {FIREWORK_SPARKS.map((spark) => (
                  <span className="spark" key={`fw-2-${spark}`} />
                ))}
              </span>
              <span className="firework firework-3">
                {FIREWORK_SPARKS.map((spark) => (
                  <span className="spark" key={`fw-3-${spark}`} />
                ))}
              </span>
              <span className="firework firework-4">
                {FIREWORK_SPARKS.map((spark) => (
                  <span className="spark" key={`fw-4-${spark}`} />
                ))}
              </span>
            </div>
            <p className="flash-congrats-kicker">Vocabulary Mastered</p>
            <h2 className="flash-congrats-title">Congratulations!</h2>
            <p className="flash-congrats-subtitle">
              Group {session.groupIndex + 1} is fully known. Great job.
            </p>
            <div className="flash-congrats-stats">
              <div className="flash-stat">
                <span className="flash-stat-label">Group cards</span>
                <strong className="flash-stat-value">{session.groupSize}</strong>
              </div>
              <div className="flash-stat">
                <span className="flash-stat-label">Known in group</span>
                <strong className="flash-stat-value">{session.knownCount}</strong>
              </div>
              <div className="flash-stat">
                <span className="flash-stat-label">Group accuracy</span>
                <strong className="flash-stat-value">{completionRate}%</strong>
              </div>
            </div>
            <p className="flash-congrats-note">
              {canGoNextGroup
                ? "Use Next group to continue, or Restart group to practice this group again."
                : "You finished the final group. Restart group anytime for another round."}
            </p>
          </div>
        ) : session.completed ? (
          <div className="details-markdown flash-summary-page">
            <h2 className="md-h2">Group Summary</h2>
            <p className="md-p">
              Group {session.groupIndex + 1} is completed.
            </p>
            <ul className="md-list">
              <li>
                Total cards: <strong>{session.groupSize}</strong>
              </li>
              <li>
                Known: <strong>{session.knownCount}</strong>
              </li>
              <li>
                Unknown: <strong>{session.unknownCount}</strong>
              </li>
              <li>
                Accuracy: <strong>{completionRate}%</strong>
              </li>
            </ul>
            {session.unknownWords.length > 0 && (
              <>
                <h3 className="md-h3">Unknown words</h3>
                <ul className="md-list">
                  {session.unknownWords.map((word, index) => (
                    <li key={`${word}-${index}`}>{word}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="md-p">
              {canGoNextGroup
                ? "Use Next group to continue, or Restart group to review again."
                : "This is the final group. Restart group if you want to practice again."}
            </p>
          </div>
        ) : currentCard ? (
          <FlashCard card={currentCard} isFlipped={isFlipped} onFlip={onFlip} />
        ) : (
          <div className="empty-panel">No card available in this group.</div>
        )}
      </div>

      {!session.completed && (
        <div className="actions-row flash-bottom-actions">
          <button className="danger" onClick={onMarkUnknown} type="button">
            Mark unknown
          </button>
          <button onClick={onMarkKnown} type="button">
            Mark known
          </button>
        </div>
      )}

      {isFinalGroupDone && !showCongratsPage && <p className="hint">Final group completed. Great job.</p>}
    </section>
  );
}
