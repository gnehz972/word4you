import type { AppSettings } from "../types";

interface Props {
  settings: AppSettings;
  loading: boolean;
  saving: boolean;
  testing: boolean;
  providerConfigured: boolean;
  onChange: (updater: (current: AppSettings) => AppSettings) => void;
  onSave: () => Promise<void>;
  onTest: () => Promise<void>;
}

export function SettingsView({
  settings,
  loading,
  saving,
  testing,
  providerConfigured,
  onChange,
  onSave,
  onTest,
}: Props) {
  return (
    <section className="page-section">
      <div className="section-header">
        <h2>Settings</h2>
      </div>
      <div className="form-grid">
        <label>
          Provider
          <select
            value={settings.aiProvider}
            onChange={(event) => onChange((current) => ({ ...current, aiProvider: event.target.value }))}
          >
            <option value="gemini">Gemini</option>
            <option value="qwen">QWEN</option>
          </select>
        </label>
        <label>
          Gemini API Key
          <input
            type="password"
            value={settings.geminiApiKey}
            onChange={(event) => onChange((current) => ({ ...current, geminiApiKey: event.target.value }))}
          />
        </label>
        <label>
          Gemini Model
          <input
            value={settings.geminiModelName}
            onChange={(event) => onChange((current) => ({ ...current, geminiModelName: event.target.value }))}
          />
        </label>
        <label>
          QWEN API Key
          <input
            type="password"
            value={settings.qwenApiKey}
            onChange={(event) => onChange((current) => ({ ...current, qwenApiKey: event.target.value }))}
          />
        </label>
        <label>
          QWEN Model
          <input
            value={settings.qwenModelName}
            onChange={(event) => onChange((current) => ({ ...current, qwenModelName: event.target.value }))}
          />
        </label>
        <label>
          Vocabulary Base Directory
          <input
            value={settings.vocabularyBaseDir}
            onChange={(event) => onChange((current) => ({ ...current, vocabularyBaseDir: event.target.value }))}
          />
        </label>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={settings.gitEnabled}
            onChange={(event) => onChange((current) => ({ ...current, gitEnabled: event.target.checked }))}
          />
          Keep CLI git integration enabled
        </label>
        <label>
          Git Remote URL
          <input
            value={settings.gitRemoteUrl}
            onChange={(event) => onChange((current) => ({ ...current, gitRemoteUrl: event.target.value }))}
          />
        </label>
      </div>
      <div className="actions-row">
        <button disabled={loading || saving} onClick={() => void onSave()} type="button">
          {saving ? "Saving..." : "Save settings"}
        </button>
        <button
          className="secondary"
          disabled={loading || testing || !providerConfigured}
          onClick={() => void onTest()}
          type="button"
        >
          {testing ? "Testing..." : "Test connection"}
        </button>
      </div>
    </section>
  );
}
