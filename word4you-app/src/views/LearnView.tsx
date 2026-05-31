import { useMemo, useRef, useState } from "react";
import { DefinitionDetails } from "../components/DefinitionDetails";
import { DefinitionList } from "../components/DefinitionList";
import type { MdDefinition } from "../types";

interface Props {
  providerConfigured: boolean;
  loadingQuery: boolean;
  mutationBusy: boolean;
  savedDefinitions: MdDefinition[];
  aiResult: MdDefinition | null;
  searchText: string;
  onSearchTextChange: (value: string) => void;
  onSearch: () => Promise<void>;
  preferFreshResult: boolean;
  queryButtonLabel: string;
  saveOrUpdateLabel: string;
  canSaveOrUpdate: boolean;
  onSaveOrUpdate: () => Promise<void>;
  onDelete: (timestamp: string) => Promise<void>;
}

export function LearnView({
  providerConfigured,
  loadingQuery,
  mutationBusy,
  savedDefinitions,
  aiResult,
  searchText,
  onSearchTextChange,
  onSearch,
  preferFreshResult,
  queryButtonLabel,
  saveOrUpdateLabel,
  canSaveOrUpdate,
  onSaveOrUpdate,
  onDelete,
}: Props) {
  const [selected, setSelected] = useState<MdDefinition | null>(null);
  const [listFocusRequest, setListFocusRequest] = useState(0);
  const [isInputComposing, setIsInputComposing] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allDefinitions = useMemo(() => {
    const filtered = savedDefinitions.filter((entry) =>
      searchText.trim() ? entry.text.toLowerCase().includes(searchText.toLowerCase()) : true,
    );
    return aiResult ? [aiResult, ...filtered] : filtered;
  }, [aiResult, savedDefinitions, searchText]);

  const selectedText = selected?.text ?? "";
  const active = preferFreshResult && aiResult ? aiResult : selected ?? aiResult ?? allDefinitions[0] ?? null;
  const canManageSaved = Boolean(active?.timestamp);

  return (
    <section className="page-section learn-section">
      <div className="section-header">
        <h2>Learn</h2>
      </div>
      <div className="search-row">
        <input
          ref={inputRef}
          placeholder="Type a word or sentence and press Enter"
          value={searchText}
          onChange={(event) => onSearchTextChange(event.target.value)}
          onCompositionStart={() => setIsInputComposing(true)}
          onCompositionEnd={() => setIsInputComposing(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void onSearch();
              return;
            }
            const nativeEvent = event.nativeEvent as KeyboardEvent & { keyCode?: number };
            const isComposing = nativeEvent.isComposing || nativeEvent.keyCode === 229 || isInputComposing;
            const hasModifier = event.metaKey || event.ctrlKey || event.altKey;
            if (event.key === "ArrowDown" && !isComposing && !hasModifier) {
              event.preventDefault();
              const focusTarget = active ?? allDefinitions[0] ?? null;
              if (focusTarget) {
                setSelected(focusTarget);
                setListFocusRequest((value) => value + 1);
              }
            }
          }}
        />
        <button disabled={!providerConfigured || loadingQuery} onClick={() => void onSearch()} type="button">
          {loadingQuery ? "Running..." : queryButtonLabel}
        </button>
        <button disabled={!canSaveOrUpdate || mutationBusy} onClick={() => void onSaveOrUpdate()} type="button">
          {mutationBusy ? "Processing..." : saveOrUpdateLabel}
        </button>
        <button
          className="danger"
          disabled={!canManageSaved || mutationBusy}
          onClick={() => active?.timestamp && void onDelete(active.timestamp)}
          type="button"
        >
          Delete
        </button>
      </div>
      <div className="split-layout">
        <DefinitionList
          activeText={active?.text ?? selectedText}
          definitions={allDefinitions}
          focusRequest={listFocusRequest}
          onExitToInput={() => inputRef.current?.focus()}
          onSelect={(definition) => setSelected(definition)}
        />
        <DefinitionDetails definition={active} />
      </div>
    </section>
  );
}
