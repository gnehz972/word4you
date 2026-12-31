import { execFile, spawnSync } from "child_process";
import { createInterface } from "readline";

// Clean up error message from CLI output
function cleanErrorMessage(message: string): string {
  return (
    message
      // eslint-disable-next-line no-control-regex
      .replace(/\x1b\[[0-9;]*m/g, "") // Remove ANSI color codes
      .replace(/❌\s*/g, "") // Remove emoji
      .replace(/^Error:\s*/gim, "") // Remove "Error:" prefix
      .trim()
  );
}

// Execute a CLI command with proper error handling
// Captures both stdout and stderr to handle errors even when exit code is 0
export function executeCliCommand(
  executablePath: string,
  args: string[],
  options: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    timeout?: number;
  } = {},
): string {
  // Use spawnSync to capture both stdout and stderr
  const result = spawnSync(executablePath, args, {
    encoding: "utf8",
    timeout: options.timeout || 30000,
    cwd: options.cwd || process.cwd(),
    env: options.env || process.env,
  });

  // Check for spawn errors
  if (result.error) {
    throw new Error(result.error.message);
  }

  const stdout = result.stdout?.trim() || "";
  const stderr = result.stderr?.trim() || "";

  // If there's stderr content, it might be an error
  if (stderr) {
    const cleanedError = cleanErrorMessage(stderr);
    // If stdout is empty and stderr has content, throw the error
    if (!stdout && cleanedError) {
      throw new Error(cleanedError);
    }
  }

  // If exit code is non-zero, throw error
  if (result.status !== 0) {
    const errorMessage = cleanErrorMessage(stderr) || `Command failed with exit code ${result.status}`;
    throw new Error(errorMessage);
  }

  return stdout;
}

export function executeMachineCli(
  executablePath: string,
  args: string[],
  options: {
    env: NodeJS.ProcessEnv;
    onStatusUpdate?: (message: string) => void;
  },
): Promise<{ stdout: string; exitCode: number }> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      executablePath,
      args,
      { env: options.env, encoding: "utf8", timeout: 30000 },
      (error, stdout) => {
        if (!error) {
          resolve({ stdout, exitCode: 0 });
        } else if (typeof error.code === "number") {
          resolve({ stdout, exitCode: error.code });
        } else if (error.killed) {
          reject(
            new Error(
              "Word4You CLI timed out or exceeded its output limit. Check the notebook before retrying a write.",
            ),
          );
        } else if (error.signal) {
          reject(new Error(`Word4You CLI was interrupted (${error.signal}).`));
        } else {
          reject(new Error(`Could not run Word4You CLI (${error.code ?? "process error"}).`));
        }
      },
    );
    child.stdin?.end();
    const onStatusUpdate = options.onStatusUpdate;
    if (child.stderr && onStatusUpdate) {
      const progress = createInterface({ input: child.stderr, crlfDelay: Infinity });
      progress.on("line", (line) => {
        if (line.trim()) onStatusUpdate(line);
      });
    }
  });
}
