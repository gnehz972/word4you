import { useState } from "react";
import { ComposedSentenceCard } from "../components/ComposedSentenceCard";
import type { ComposedSentence } from "../types";

interface Props {
  loading: boolean;
  mutationBusy: boolean;
  sentence: ComposedSentence | null;
  onGenerate: (options?: { word1?: string; word2?: string }) => Promise<void>;
  onPickRandomWords: () => { word1: string; word2: string } | null;
  onSaveSentence: (content: string) => Promise<void>;
}

export function ComposeView({
  loading,
  mutationBusy,
  sentence,
  onGenerate,
  onPickRandomWords,
  onSaveSentence,
}: Props) {
  const [word1, setWord1] = useState("");
  const [word2, setWord2] = useState("");
  const canGenerate = word1.trim().length > 0 && word2.trim().length > 0;

  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Compose</h2>
      </div>
      <div className="search-row compose-input-row">
        <input placeholder="Word 1" required value={word1} onChange={(event) => setWord1(event.target.value)} />
        <input placeholder="Word 2" required value={word2} onChange={(event) => setWord2(event.target.value)} />
        <button
          className="secondary"
          disabled={loading}
          onClick={() => {
            const random = onPickRandomWords();
            if (random) {
              setWord1(random.word1);
              setWord2(random.word2);
            }
          }}
          type="button"
        >
          Random words
        </button>
        <button disabled={loading || !canGenerate} onClick={() => void onGenerate({ word1, word2 })} type="button">
          {loading ? "Generating..." : "Generate"}
        </button>
      </div>
      <ComposedSentenceCard sentence={sentence} />
      <div className="actions-row compose-save-row">
        <button
          disabled={!sentence || mutationBusy}
          onClick={() =>
            sentence &&
            void onSaveSentence(
              `## ${sentence.word2.trim() ? `${sentence.word1} + ${sentence.word2}` : sentence.word1}\n\n- ${sentence.english}\n\n- ${sentence.chinese}`,
            )
          }
          type="button"
        >
          Save sentence
        </button>
      </div>
    </section>
  );
}
