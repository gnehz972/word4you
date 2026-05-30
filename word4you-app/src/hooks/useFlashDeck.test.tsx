import { act, renderHook } from "@testing-library/react";
import { useFlashDeck } from "./useFlashDeck";
import type { MdDefinition } from "../types";

function makeDefinition(index: number): MdDefinition {
  return {
    text: `word-${index}`,
    pronunciation: "",
    definition: `definition-${index}`,
    chinese: `中文-${index}`,
    example_en: "",
    example_zh: "",
    tip: "",
    raw_output: "",
    timestamp: `ts-${index}`,
  };
}

describe("useFlashDeck", () => {
  it("chunks cards by 10", () => {
    const defs = Array.from({ length: 12 }).map((_, i) => makeDefinition(i + 1));
    const { result } = renderHook(() => useFlashDeck(defs));
    expect(result.current.groups).toHaveLength(2);
    expect(result.current.groups[0]).toHaveLength(10);
    expect(result.current.groups[1]).toHaveLength(2);
  });

  it("marks known or unknown and completes group", () => {
    const defs = Array.from({ length: 10 }).map((_, i) => makeDefinition(i + 1));
    const { result } = renderHook(() => useFlashDeck(defs));

    for (let i = 0; i < 10; i++) {
      act(() => {
        result.current.setIsFlipped(true);
        if (i % 2 === 0) result.current.markKnown();
        else result.current.markUnknown();
      });
    }

    expect(result.current.session.completed).toBe(true);
    expect(result.current.session.knownCount).toBe(5);
    expect(result.current.session.unknownCount).toBe(5);
  });

  it("enables next group after current group done", () => {
    const defs = Array.from({ length: 20 }).map((_, i) => makeDefinition(i + 1));
    const { result } = renderHook(() => useFlashDeck(defs));

    expect(result.current.canGoNextGroup).toBe(false);
    for (let i = 0; i < 10; i++) {
      act(() => {
        result.current.setIsFlipped(true);
        result.current.markKnown();
      });
    }

    expect(result.current.canGoNextGroup).toBe(true);
    act(() => {
      result.current.nextGroup();
    });
    expect(result.current.session.groupIndex).toBe(1);
    expect(result.current.session.cardIndex).toBe(0);
  });
});
