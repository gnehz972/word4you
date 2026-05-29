import { useEffect, useState } from "react";
import { loadConfig, saveConfig, testConnection } from "../api";
import type { AppSettings } from "../types";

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

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const bootstrap = async () => {
      setLoading(true);
      setError("");
      try {
        const config = await loadConfig();
        setSettings(config);
        setMessage("Settings loaded.");
      } catch (err) {
        setError(String(err));
      } finally {
        setLoading(false);
      }
    };
    void bootstrap();
  }, []);

  const persist = async () => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await saveConfig(settings);
      setMessage("Settings saved.");
      return true;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const pingConnection = async () => {
    setTesting(true);
    setError("");
    setMessage("");
    try {
      const ok = await testConnection();
      setMessage(ok ? "Connection test succeeded." : "Connection test failed.");
      return ok;
    } catch (err) {
      setError(String(err));
      return false;
    } finally {
      setTesting(false);
    }
  };

  const providerConfigured =
    settings.aiProvider === "gemini"
      ? settings.geminiApiKey.trim().length > 0
      : settings.qwenApiKey.trim().length > 0;

  return {
    settings,
    setSettings,
    loading,
    saving,
    testing,
    providerConfigured,
    message,
    error,
    setMessage,
    setError,
    persist,
    pingConnection,
  };
}
