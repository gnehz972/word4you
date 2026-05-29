import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";
import { loadConfig, queryWord, saveConfig, saveEntry } from "./api";
import { parseRawMdDefinition } from "./parser";
import type { AppSettings, MdDefinition } from "./types";

const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: "gemini",
  geminiApiKey: "",
  geminiModelName: "gemini-2.5-flash-lite",
  qwenApiKey: "",
  qwenModelName: "qwen-flash",
  vocabularyBaseDir: "~",
  gitEnabled: false,
  gitRemoteUrl: "",
};

function App() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [searchText, setSearchText] = useState("");
  const [result, setResult] = useState<MdDefinition | null>(null);
  const [status, setStatus] = useState("Load config to begin.");
  const [errorMessage, setErrorMessage] = useState("");
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [queryLoading, setQueryLoading] = useState(false);
  const [savingResult, setSavingResult] = useState(false);

  useEffect(() => {
    const initializeSettings = async () => {
      try {
        const config = await loadConfig();
        setSettings(config);
        setStatus("Settings loaded.");
      } catch (error) {
        console.error(error);
        setErrorMessage(String(error));
      } finally {
        setSettingsLoading(false);
      }
    };

    void initializeSettings();
  }, []);

  const providerApiConfigured = useMemo(() => {
    if (settings.aiProvider === "gemini") {
      return settings.geminiApiKey.trim().length > 0;
    }
    return settings.qwenApiKey.trim().length > 0;
  }, [settings.aiProvider, settings.geminiApiKey, settings.qwenApiKey]);

  const onSaveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");
    try {
      await saveConfig(settings);
      setStatus("Settings saved.");
    } catch (error) {
      setErrorMessage(String(error));
    }
  };

  const onQuery = async () => {
    const text = searchText.trim();
    if (!text) return;
    setErrorMessage("");
    setQueryLoading(true);
    setResult(null);
    try {
      const markdown = await queryWord(text);
      const parsed = parseRawMdDefinition(markdown, text);
      if (!parsed) {
        throw new Error("Could not parse query output.");
      }
      setResult(parsed);
      setStatus("Query completed.");
    } catch (error) {
      setErrorMessage(String(error));
    } finally {
      setQueryLoading(false);
    }
  };

  const onSaveResult = async () => {
    if (!result) return;
    setErrorMessage("");
    setSavingResult(true);
    try {
      const saveMessage = await saveEntry(result.raw_output);
      setStatus(saveMessage || "Saved to vocabulary notebook.");
    } catch (error) {
      setErrorMessage(String(error));
    } finally {
      setSavingResult(false);
    }
  };

  return (
    <main className="app">
      <h1>Word4You Desktop MVP</h1>
      <p className="status">{status}</p>
      {errorMessage && <p className="error">{errorMessage}</p>}

      <section className="panel">
        <h2>Settings</h2>
        <form className="grid" onSubmit={onSaveSettings}>
          <label>
            Provider
            <select
              value={settings.aiProvider}
              onChange={(event) => setSettings((prev) => ({ ...prev, aiProvider: event.target.value }))}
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
              onChange={(event) => setSettings((prev) => ({ ...prev, geminiApiKey: event.target.value }))}
            />
          </label>
          <label>
            Gemini Model
            <input
              value={settings.geminiModelName}
              onChange={(event) => setSettings((prev) => ({ ...prev, geminiModelName: event.target.value }))}
            />
          </label>
          <label>
            QWEN API Key
            <input
              type="password"
              value={settings.qwenApiKey}
              onChange={(event) => setSettings((prev) => ({ ...prev, qwenApiKey: event.target.value }))}
            />
          </label>
          <label>
            QWEN Model
            <input
              value={settings.qwenModelName}
              onChange={(event) => setSettings((prev) => ({ ...prev, qwenModelName: event.target.value }))}
            />
          </label>
          <label>
            Vocabulary Base Dir
            <input
              value={settings.vocabularyBaseDir}
              onChange={(event) => setSettings((prev) => ({ ...prev, vocabularyBaseDir: event.target.value }))}
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={settings.gitEnabled}
              onChange={(event) => setSettings((prev) => ({ ...prev, gitEnabled: event.target.checked }))}
            />
            Enable Git
          </label>
          <label>
            Git Remote URL
            <input
              value={settings.gitRemoteUrl}
              onChange={(event) => setSettings((prev) => ({ ...prev, gitRemoteUrl: event.target.value }))}
            />
          </label>
          <button disabled={settingsLoading} type="submit">
            Save Settings
          </button>
        </form>
      </section>

      <section className="panel">
        <h2>Learn (Query + Save)</h2>
        <div className="query-bar">
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Enter a word / phrase / sentence"
          />
          <button disabled={settingsLoading || !providerApiConfigured || queryLoading} onClick={onQuery}>
            {queryLoading ? "Querying..." : "Query"}
          </button>
          <button disabled={!result || savingResult} onClick={onSaveResult}>
            {savingResult ? "Saving..." : "Save to Notebook"}
          </button>
        </div>
        {!providerApiConfigured && (
          <p className="hint">Configure an API key for the selected provider before querying.</p>
        )}
        {result && (
          <article className="result">
            <h3>{result.text}</h3>
            <p>
              <strong>Pronunciation:</strong> {result.pronunciation || "-"}
            </p>
            <p>
              <strong>Definition:</strong> {result.definition || "-"}
            </p>
            <p>
              <strong>Chinese:</strong> {result.chinese || "-"}
            </p>
            <p>
              <strong>Example EN:</strong> {result.example_en || "-"}
            </p>
            <p>
              <strong>Example ZH:</strong> {result.example_zh || "-"}
            </p>
            <p>
              <strong>Tip:</strong> {result.tip || "-"}
            </p>
            <details>
              <summary>Raw Markdown Output</summary>
              <pre>{result.raw_output}</pre>
            </details>
          </article>
        )}
      </section>
    </main>
  );
}

export default App;
