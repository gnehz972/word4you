import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { LearnView } from "./LearnView";
import type { MdDefinition } from "../types";

function makeDefinition(text: string, timestamp = "ts-1"): MdDefinition {
  return {
    text,
    pronunciation: "",
    definition: "definition",
    chinese: "中文",
    example_en: "",
    example_zh: "",
    tip: "",
    raw_output: "> definition",
    timestamp,
  };
}

describe("LearnView", () => {
  it("shows contextual button labels and hides refresh/update button", () => {
    const def = makeDefinition("hello");
    render(
      <LearnView
        aiResult={def}
        canSaveOrUpdate
        loadingQuery={false}
        mutationBusy={false}
        onDelete={async () => {}}
        onSaveOrUpdate={async () => {}}
        onSearch={async () => {}}
        onSearchTextChange={() => {}}
        preferFreshResult
        providerConfigured
        queryButtonLabel="Requery"
        saveOrUpdateLabel="Update"
        savedDefinitions={[def]}
        searchText="hello"
      />,
    );

    expect(screen.getByRole("button", { name: "Requery" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Update" })).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Refresh + Update" })).toBeNull();
  });

  it("calls search when pressing enter in input", () => {
    const onSearch = vi.fn().mockResolvedValue(undefined);
    render(
      <LearnView
        aiResult={null}
        canSaveOrUpdate={false}
        loadingQuery={false}
        mutationBusy={false}
        onDelete={async () => {}}
        onSaveOrUpdate={async () => {}}
        onSearch={onSearch}
        onSearchTextChange={() => {}}
        preferFreshResult={false}
        providerConfigured
        queryButtonLabel="Query"
        saveOrUpdateLabel="Save"
        savedDefinitions={[]}
        searchText=""
      />,
    );

    fireEvent.keyDown(screen.getByPlaceholderText("Type a word or sentence and press Enter"), {
      key: "Enter",
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});
