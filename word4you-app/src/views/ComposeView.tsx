import { useState } from "react";
import { ComposedSentenceCard } from "../components/ComposedSentenceCard";
import type { ComposedSentence } from "../types";

interface Props {
  loading: boolean;
  mutationBusy: boolean;
  currentWords: { word1: string; word2: string } | null;
  sentence: ComposedSentence | null;
  onGenerate: (options?: { word1?: string; word2?: string; useCurrent?: boolean }) => Promise<void>;
  onSaveSentence: (content: string) => Promise<void>;
}

export function ComposeView({
  loading,
  mutationBusy,
  currentWords,
  sentence,
  onGenerate,
  onSaveSentence,
}: Props) {
  const [word1, setWord1] = useState("");
  const [word2, setWord2] = useState("");

  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Compose</h2>
      </div>
      <div className="search-row">
        <input placeholder="Word 1 (optional)" value={word1} onChange={(event) => setWord1(event.target.value)} />
        <input placeholder="Word 2 (optional)" value={word2} onChange={(event) => setWord2(event.target.value)} />
        <button disabled={loading} onClick={() => void onGenerate({ word1, word2 })} type="button">
          {loading ? "Generating..." : "Generate"}
        </button>
      </div>
      <div className="actions-row">
        <button className="secondary" disabled={loading || !currentWords} onClick={() => void onGenerate({ useCurrent: true })} type="button">
          Regenerate same words
        </button>
        <button className="secondary" disabled={loading} onClick={() => void onGenerate()} type="button">
          Random words
        </button>
        <button
          disabled={!sentence || mutationBusy}
          onClick={() =>
            sentence &&
            void onSaveSentence(`## ${sentence.word1} + ${sentence.word2}\n\n- ${sentence.english}\n\n- ${sentence.chinese}`)
          }
          type="button"
        >
          Save sentence
        </button>
      </div>
      <ComposedSentenceCard sentence={sentence} />
    </section>
  );
}
