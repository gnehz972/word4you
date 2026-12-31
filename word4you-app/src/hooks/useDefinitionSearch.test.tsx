import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import type { MdDefinition } from "../types";
import { useDefinitionSearch } from "./useDefinitionSearch";

const queryWordMock = vi.fn();
const generated: MdDefinition = {
  text: "hello",
  pronunciation: "həˈloʊ",
  definition: "greeting",
  chinese: "你好",
  example_en: "",
  example_zh: "",
  tip: "",
  raw_output: "## hello\n\n*/həˈloʊ/*\n> greeting\n**你好**",
  timestamp: "",
};

vi.mock("../api", () => ({
  queryWord: (...args: unknown[]) => queryWordMock(...args),
}));

describe("useDefinitionSearch", () => {
  beforeEach(() => {
    queryWordMock.mockReset();
  });

  it("exposes exact local match and still allows requery", async () => {
    const local: MdDefinition = {
      text: "hello",
      pronunciation: "",
      definition: "local",
      chinese: "",
      example_en: "",
      example_zh: "",
      tip: "",
      raw_output: "",
      timestamp: "",
    };
    const map = new Map<string, MdDefinition>([["hello", local]]);
    const { result } = renderHook(() => useDefinitionSearch(map));
    queryWordMock.mockResolvedValue(generated);

    await act(async () => {
      await result.current.search("hello");
    });

    expect(queryWordMock).toHaveBeenCalledWith("hello");
    expect(result.current.matchedSavedDefinition?.text).toBe("hello");
    expect(result.current.hasFreshResult).toBe(true);
    expect(result.current.aiResult?.text).toBe("hello");
  });

  it("queries and stores ai result for unknown word", async () => {
    queryWordMock.mockResolvedValue(generated);
    const { result } = renderHook(() => useDefinitionSearch(new Map()));

    await act(async () => {
      await result.current.search("hello");
    });

    expect(queryWordMock).toHaveBeenCalledWith("hello");
    expect(result.current.aiResult).toEqual(generated);
  });

  it("clears aiResult immediately when input text changes", async () => {
    queryWordMock.mockResolvedValue(generated);
    const { result } = renderHook(() => useDefinitionSearch(new Map()));

    await act(async () => {
      await result.current.search("hello");
    });
    expect(result.current.aiResult?.text).toBe("hello");

    act(() => {
      result.current.setSearchText("hello!");
    });
    expect(result.current.aiResult).toBeNull();
    expect(result.current.hasFreshResult).toBe(false);
  });
});
