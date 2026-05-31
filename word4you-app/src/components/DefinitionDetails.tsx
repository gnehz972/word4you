import type { MdDefinition } from "../types";
import {
  buildDefinitionMarkdown,
  renderMarkdown,
  stripLeadingHeading,
} from "./markdownRendering";

interface Props {
  definition: MdDefinition | null;
}

export function DefinitionDetails({ definition }: Props) {
  if (!definition) {
    return <div className="empty-panel">Select a word to see details.</div>;
  }

  const markdownContent = definition.raw_output?.trim() || buildDefinitionMarkdown(definition);
  const contentWithoutLeadingHeading = stripLeadingHeading(markdownContent);

  return (
    <article className="details-card details-markdown">
      <h2 className="md-h2">{definition.text}</h2>
      {renderMarkdown(contentWithoutLeadingHeading)}
    </article>
  );
}
