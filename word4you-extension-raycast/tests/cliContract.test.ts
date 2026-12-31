import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { decodeCliReply } from "../src/services/cliContract.ts";
import { executeMachineCli } from "../src/utils/execUtils.ts";

const warningReply = readFileSync(
  new URL("../../word4you-cli/tests/fixtures/local-write-git-warning.json", import.meta.url),
  "utf8",
);

test("keeps local success distinct from a Git warning", () => {
  const result = decodeCliReply("save", warningReply, 0);
  assert.deepEqual(result, {
    git: { status: "failed", warning: "Notebook changed locally, but the Git commit failed." },
  });
});

test("rejects malformed or mismatched process replies", () => {
  assert.throws(() => decodeCliReply("save", `human output\n${warningReply}`, 0), /did not return JSON/);
  assert.throws(() => decodeCliReply("save", warningReply.replace('"version":1', '"version":2'), 0), /mismatched/);
  assert.throws(() => decodeCliReply("delete", warningReply, 0), /mismatched/);
  assert.throws(() => decodeCliReply("save", warningReply, 1), /invalid reply or exit status/);
  assert.throws(
    () =>
      decodeCliReply(
        "delete",
        '{"version":1,"command":"delete","ok":false,"error":{"code":"missing_entry","message":"Entry not found."}}',
        1,
      ),
    /Entry not found/,
  );
});

test("streams complete UTF-8 progress lines without mixing them into stdout", async () => {
  const progress: string[] = [];
  const script = `
    const bytes = Buffer.from("正在保存\\n");
    process.stderr.write(bytes.subarray(0, 1));
    setTimeout(() => {
      process.stderr.write(bytes.subarray(1));
      process.stdout.write(${JSON.stringify(warningReply)});
    }, 20);
  `;
  const { stdout, exitCode } = await executeMachineCli(process.execPath, ["-e", script], {
    env: process.env,
    onStatusUpdate: (line) => progress.push(line),
  });
  assert.deepEqual(progress, ["正在保存"]);
  assert.equal(decodeCliReply("save", stdout, exitCode).git.status, "failed");
});
