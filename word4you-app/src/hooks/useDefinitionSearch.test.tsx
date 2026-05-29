import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import type { MdDefinition } from "../types";
import { useDefinitionSearch } from "./useDefinitionSearch";

const queryWordMock = vi.fn();

vi.mock("../api", () => ({
  queryWord: (...args: unknown[]) => queryWordMock(...args),
}));

describe("useDefinitionSearch", () => {
  beforeEach(() => {
    queryWordMock.mockReset();
  });

  it("skips remote query when local definition exists", async () => {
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

    await act(async () => {
      await result.current.search("hello");
    });

    expect(queryWordMock).not.toHaveBeenCalled();
    expect(result.current.aiResult).toBeNull();
  });

  it("queries and stores ai result for unknown word", async () => {
    queryWordMock.mockResolvedValue(`*/həˈloʊ/*\n> greeting\n**你好**`);
    const { result } = renderHook(() => useDefinitionSearch(new Map()));

    await act(async () => {
      await result.current.search("hello");
    });

    expect(queryWordMock).toHaveBeenCalledWith("hello");
    expect(result.current.aiResult?.text).toBe("hello");
  });
});
