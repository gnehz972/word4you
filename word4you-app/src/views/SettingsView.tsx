import type { AppSettings } from "../types";
import { open } from "@tauri-apps/plugin-dialog";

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
  const pickVocabularyBaseDir = async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      defaultPath: settings.vocabularyBaseDir.trim() || "~",
    });
    if (typeof selected === "string") {
      onChange((current) => ({ ...current, vocabularyBaseDir: selected }));
    }
  };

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
          <div className="path-input-with-action">
            <input
              value={settings.vocabularyBaseDir}
              onChange={(event) => onChange((current) => ({ ...current, vocabularyBaseDir: event.target.value }))}
            />
            <button
              aria-label="Choose vocabulary base directory"
              className="secondary icon-button mac-icon-button"
              disabled={loading || saving}
              onClick={() => void pickVocabularyBaseDir()}
              title="Choose vocabulary base directory"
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
      <div className="actions-row settings-actions-row">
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
