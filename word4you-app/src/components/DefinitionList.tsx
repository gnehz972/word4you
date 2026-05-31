import type { MdDefinition } from "../types";

interface Props {
  definitions: MdDefinition[];
  activeText: string;
  onSelect: (definition: MdDefinition) => void;
}

export function DefinitionList({ definitions, activeText, onSelect }: Props) {
  if (!definitions.length) {
    return <div className="empty-panel">No entries found.</div>;
  }

  return (
    <div className="list-panel">
      {definitions.map((definition) => (
        <button
          key={`${definition.text}-${definition.timestamp}`}
          className={`list-item ${activeText === definition.text ? "active" : ""}`}
          onClick={() => onSelect(definition)}
          type="button"
        >
          <span className="list-item-line">
            <strong>{definition.text}</strong>
            {(definition.chinese || definition.definition) ? (
              <span>{` ${definition.chinese || definition.definition}`}</span>
            ) : null}
          </span>
        </button>
      ))}
    </div>
  );
}
