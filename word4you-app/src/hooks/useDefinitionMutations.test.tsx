import { act, renderHook } from "@testing-library/react";
import { vi } from "vitest";
import { useDefinitionMutations } from "./useDefinitionMutations";

const { saveEntry } = vi.hoisted(() => ({ saveEntry: vi.fn() }));
vi.mock("../api", () => ({ saveEntry }));

it("shows a Git warning and refreshes instead of retrying a successful local write", async () => {
  saveEntry.mockResolvedValueOnce({ git: { status: "failed", warning: "Local write succeeded; Git failed." } });
  const refresh = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(() => useDefinitionMutations(refresh));

  await act(async () => {
    await result.current.save("## Word");
  });

  expect(result.current.message).toBe("Local write succeeded; Git failed.");
  expect(result.current.error).toBe("");
  expect(refresh).toHaveBeenCalledOnce();
  expect(saveEntry).toHaveBeenCalledOnce();
});
