import { chmodSync, copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { execSync } from "node:child_process";

function getHostTargetTriple() {
  const rustcOutput = execSync("rustc -vV", { encoding: "utf-8" });
  const hostLine = rustcOutput
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("host:"));

  if (!hostLine) {
    throw new Error("Unable to read rustc host triple.");
  }

  return hostLine.replace("host:", "").trim();
}

const appRoot = resolve(dirname(new URL(import.meta.url).pathname), "..");
const sourceBinary = resolve(appRoot, "../word4you-cli/target/release/word4you");
const sidecarDir = resolve(appRoot, "src-tauri/binaries");
const hostTriple = getHostTargetTriple();
const sidecarWithTriple = join(sidecarDir, `word4you-${hostTriple}`);
const sidecarWithoutTriple = join(sidecarDir, "word4you");

if (!existsSync(sourceBinary)) {
  throw new Error(
    `Missing CLI release binary at ${sourceBinary}. Run "cargo build --release" in word4you-cli first.`,
  );
}

mkdirSync(sidecarDir, { recursive: true });
copyFileSync(sourceBinary, sidecarWithTriple);
copyFileSync(sourceBinary, sidecarWithoutTriple);
chmodSync(sidecarWithTriple, 0o755);
chmodSync(sidecarWithoutTriple, 0o755);

console.log(`Prepared sidecar binary: ${sidecarWithTriple}`);
