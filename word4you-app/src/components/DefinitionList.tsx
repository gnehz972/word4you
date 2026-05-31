import { useEffect, useRef, useState } from "react";
import type { MdDefinition } from "../types";

interface Props {
  definitions: MdDefinition[];
  activeText: string;
  focusRequest: number;
  onExitToInput: () => void;
  onSelect: (definition: MdDefinition) => void;
}

export function DefinitionList({ definitions, activeText, focusRequest, onExitToInput, onSelect }: Props) {
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [keyboardNavigationMode, setKeyboardNavigationMode] = useState(false);

  const moveSelection = (direction: 1 | -1) => {
    if (!definitions.length) return;
    const currentIndex = definitions.findIndex((definition) => definition.text === activeText);
    const startIndex = currentIndex >= 0 ? currentIndex : 0;
    const nextIndex = Math.max(0, Math.min(definitions.length - 1, startIndex + direction));
    const target = definitions[nextIndex];
    if (!target) return;
    onSelect(target);
    itemRefs.current[nextIndex]?.focus();
  };

  useEffect(() => {
    if (focusRequest <= 0 || !definitions.length) return;
    setKeyboardNavigationMode(true);
    const activeIndex = definitions.findIndex((definition) => definition.text === activeText);
    const targetIndex = activeIndex >= 0 ? activeIndex : 0;
    const target = definitions[targetIndex];
    if (!target) return;
    if (activeIndex < 0) {
      onSelect(target);
    }
    itemRefs.current[targetIndex]?.focus();
  }, [focusRequest, definitions, activeText, onSelect]);

  if (!definitions.length) {
    return <div className="empty-panel">No entries found.</div>;
  }

  return (
    <div
      aria-label="Saved definitions"
      className={`list-panel ${keyboardNavigationMode ? "keyboard-nav" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setKeyboardNavigationMode(true);
          moveSelection(1);
        } else if (event.key === "ArrowUp") {
          const currentIndex = definitions.findIndex((definition) => definition.text === activeText);
          const atTop = currentIndex <= 0;
          event.preventDefault();
          if (atTop) {
            onExitToInput();
            return;
          }
          setKeyboardNavigationMode(true);
          moveSelection(-1);
        }
      }}
      onMouseMove={() => {
        if (keyboardNavigationMode) {
          setKeyboardNavigationMode(false);
        }
      }}
      role="listbox"
      tabIndex={0}
    >
      {definitions.map((definition, index) => (
        <button
          aria-selected={activeText === definition.text}
          key={`${definition.text}-${definition.timestamp}`}
          className={`list-item ${activeText === definition.text ? "active" : ""}`}
          onClick={() => onSelect(definition)}
          ref={(element) => {
            itemRefs.current[index] = element;
          }}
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
