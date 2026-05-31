import type { ComposedSentence } from "../types";

interface Props {
  sentence: ComposedSentence | null;
}

export function ComposedSentenceCard({ sentence }: Props) {
  if (!sentence) {
    return <div className="empty-panel">Generate a sentence to see output.</div>;
  }

  return (
    <article className="details-card">
      <h3>
        {sentence.word2.trim() ? `${sentence.word1} + ${sentence.word2}` : sentence.word1}
      </h3>
      <p>
        <strong>English:</strong> {sentence.english}
      </p>
      <p>
        <strong>Chinese:</strong> {sentence.chinese}
      </p>
      <details>
        <summary>Raw output</summary>
        <pre>{sentence.raw_output}</pre>
      </details>
    </article>
  );
}
