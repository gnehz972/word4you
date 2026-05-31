import type { ImportExportResult, ImportPreview, ImportMode } from "../types";
import { open, save } from "@tauri-apps/plugin-dialog";

interface Props {
  notebookPath: string;
  sourcePath: string;
  destinationPath: string;
  mode: ImportMode;
  preview: ImportPreview | null;
  busy: boolean;
  onSourcePathChange: (value: string) => void;
  onDestinationPathChange: (value: string) => void;
  onModeChange: (mode: ImportMode) => void;
  onPreview: () => Promise<void>;
  onExport: () => Promise<void>;
  onImport: () => Promise<void>;
  lastResult: ImportExportResult | null;
}

export function ImportExportView({
  notebookPath,
  sourcePath,
  destinationPath,
  mode,
  preview,
  busy,
  onSourcePathChange,
  onDestinationPathChange,
  onModeChange,
  onPreview,
  onExport,
  onImport,
  lastResult,
}: Props) {
  const pickImportSource = async () => {
    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        { name: "Markdown files", extensions: ["md", "markdown", "txt"] },
        { name: "All files", extensions: ["*"] },
      ],
    });
    if (typeof selected === "string") {
      onSourcePathChange(selected);
    }
  };

  const pickExportDestination = async () => {
    const selected = await save({
      defaultPath: destinationPath.trim() || "vocabulary_notebook.backup.md",
      filters: [
        { name: "Markdown files", extensions: ["md", "markdown", "txt"] },
        { name: "All files", extensions: ["*"] },
      ],
    });
    if (selected) {
      onDestinationPathChange(selected);
    }
  };

  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Import / Export</h2>
      </div>
      <p className="hint">Notebook path: {notebookPath || "-"}</p>
      <div className="form-grid">
        <label>
          Import source file path
          <div className="path-input-with-action">
            <input value={sourcePath} onChange={(event) => onSourcePathChange(event.target.value)} />
            <button
              aria-label="Choose import source file"
              className="secondary icon-button mac-icon-button"
              disabled={busy}
              onClick={() => void pickImportSource()}
              title="Choose import source file"
              type="button"
            >
              <svg aria-hidden="true" className="icon-svg" viewBox="0 0 24 24">
                <path
                  d="M3.5 6.5a2 2 0 0 1 2-2h4.2l1.4 1.8h7.4a2 2 0 0 1 2 2v1.2h-17zM3.5 9.5h17v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
          </div>
        </label>
        <label>
          Import mode
          <select value={mode} onChange={(event) => onModeChange(event.target.value as ImportMode)}>
            <option value="merge">Merge</option>
            <option value="replace">Replace</option>
          </select>
        </label>
        <label>
          Export destination path
          <div className="path-input-with-action">
            <input value={destinationPath} onChange={(event) => onDestinationPathChange(event.target.value)} />
            <button
              aria-label="Choose export destination"
              className="secondary icon-button mac-icon-button"
              disabled={busy}
              onClick={() => void pickExportDestination()}
              title="Choose export destination"
              type="button"
            >
              <svg aria-hidden="true" className="icon-svg" viewBox="0 0 24 24">
                <path
                  d="M3.5 6.5a2 2 0 0 1 2-2h4.2l1.4 1.8h7.4a2 2 0 0 1 2 2v1.2h-17zM3.5 9.5h17v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.6"
                />
              </svg>
            </button>
          </div>
        </label>
      </div>
      <div className="actions-row import-export-actions-row">
        <button className="secondary" disabled={busy || !sourcePath.trim()} onClick={() => void onPreview()} type="button">
          Preview import
        </button>
        <button className="secondary" disabled={busy || !destinationPath.trim()} onClick={() => void onExport()} type="button">
          Export notebook
        </button>
        <button disabled={busy || !sourcePath.trim()} onClick={() => void onImport()} type="button">
          Import now
        </button>
      </div>
      {preview && (
        <div className="details-card compact">
          <h3>Import preview</h3>
          <p>Source entries: {preview.sourceEntries}</p>
          <p>Existing entries: {preview.existingEntries}</p>
          <p>Would add: {preview.wouldAddEntries}</p>
          <p>Would skip: {preview.wouldSkipEntries}</p>
        </div>
      )}
      {lastResult && (
        <div className="details-card compact">
          <h3>Last operation</h3>
          <p>Mode: {lastResult.mode}</p>
          <p>Source entries: {lastResult.sourceEntries}</p>
          <p>Affected entries: {lastResult.affectedEntries}</p>
          <p>Skipped entries: {lastResult.skippedEntries}</p>
          <p>Path: {lastResult.notebookPath}</p>
        </div>
      )}
    </section>
  );
}
