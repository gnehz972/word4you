import type { ImportExportResult, ImportPreview, ImportMode } from "../types";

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
  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Import / Export</h2>
      </div>
      <p className="hint">Notebook path: {notebookPath || "-"}</p>
      <div className="form-grid">
        <label>
          Import source file path
          <input value={sourcePath} onChange={(event) => onSourcePathChange(event.target.value)} />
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
          <input value={destinationPath} onChange={(event) => onDestinationPathChange(event.target.value)} />
        </label>
      </div>
      <div className="actions-row">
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
