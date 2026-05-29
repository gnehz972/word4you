import type { MdDefinition } from "../types";

interface Props {
  definition: MdDefinition | null;
}

export function DefinitionDetails({ definition }: Props) {
  if (!definition) {
    return <div className="empty-panel">Select a word to see details.</div>;
  }

  return (
    <article className="details-card">
      <h3>{definition.text}</h3>
      <p>
        <strong>Pronunciation:</strong> {definition.pronunciation || "-"}
      </p>
      <p>
        <strong>Definition:</strong> {definition.definition || "-"}
      </p>
      <p>
        <strong>Chinese:</strong> {definition.chinese || "-"}
      </p>
      <p>
        <strong>Example EN:</strong> {definition.example_en || "-"}
      </p>
      <p>
        <strong>Example ZH:</strong> {definition.example_zh || "-"}
      </p>
      <p>
        <strong>Tip:</strong> {definition.tip || "-"}
      </p>
      <details>
        <summary>Raw output</summary>
        <pre>{definition.raw_output}</pre>
      </details>
    </article>
  );
}
