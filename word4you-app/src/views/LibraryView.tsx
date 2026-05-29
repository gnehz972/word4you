import { useMemo, useState } from "react";
import { DefinitionDetails } from "../components/DefinitionDetails";
import { DefinitionList } from "../components/DefinitionList";
import type { MdDefinition } from "../types";

interface Props {
  definitions: MdDefinition[];
  mutationBusy: boolean;
  onDelete: (timestamp: string) => Promise<void>;
  onUpdate: (text: string, timestamp: string) => Promise<void>;
}

export function LibraryView({ definitions, mutationBusy, onDelete, onUpdate }: Props) {
  const [searchText, setSearchText] = useState("");
  const [selected, setSelected] = useState<MdDefinition | null>(definitions[0] ?? null);

  const filtered = useMemo(
    () =>
      definitions.filter((definition) =>
        searchText.trim() ? definition.text.toLowerCase().includes(searchText.toLowerCase()) : true,
      ),
    [definitions, searchText],
  );

  const active = selected ?? filtered[0] ?? null;

  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Library</h2>
      </div>
      <div className="search-row">
        <input
          placeholder="Search saved entries"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button
          className="danger"
          disabled={!active?.timestamp || mutationBusy}
          onClick={() => active?.timestamp && void onDelete(active.timestamp)}
          type="button"
        >
          Delete
        </button>
        <button
          className="secondary"
          disabled={!active?.timestamp || mutationBusy}
          onClick={() => active?.timestamp && void onUpdate(active.text, active.timestamp)}
          type="button"
        >
          Refresh + Update
        </button>
      </div>
      <div className="split-layout">
        <DefinitionList
          activeText={active?.text ?? ""}
          definitions={filtered}
          onSelect={(definition) => setSelected(definition)}
        />
        <DefinitionDetails definition={active} />
      </div>
    </section>
  );
}
