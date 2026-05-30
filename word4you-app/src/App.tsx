import { useEffect, useState } from "react";
import "./App.css";
import {
  exportNotebook,
  getNotebookPath,
  importNotebook,
  previewImport,
} from "./api";
import { AppShell, type AppTab } from "./components/AppShell";
import { buildComposedSentenceMarkdown } from "./parser";
import { useCompose } from "./hooks/useCompose";
import { useDefinitionMutations } from "./hooks/useDefinitionMutations";
import { useDefinitionSearch } from "./hooks/useDefinitionSearch";
import { useFlashDeck } from "./hooks/useFlashDeck";
import { useSavedDefinitions } from "./hooks/useSavedDefinitions";
import { useSettings } from "./hooks/useSettings";
import { ComposeView } from "./views/ComposeView";
import { FlashCardsView } from "./views/FlashCardsView";
import { ImportExportView } from "./views/ImportExportView";
import { LearnView } from "./views/LearnView";
import { LibraryView } from "./views/LibraryView";
import { SettingsView } from "./views/SettingsView";
import type { ImportExportResult, ImportMode, ImportPreview } from "./types";

function App() {
  const [tab, setTab] = useState<AppTab>("learn");
  const [status, setStatus] = useState("");
  const [globalError, setGlobalError] = useState("");

  const settings = useSettings();
  const saved = useSavedDefinitions();
  const search = useDefinitionSearch(saved.definitionMap);
  const flashDeck = useFlashDeck(saved.definitions);
  const compose = useCompose(saved.definitions);
  const mutations = useDefinitionMutations(saved.refresh);

  const [notebookPath, setNotebookPath] = useState("");
  const [sourcePath, setSourcePath] = useState("");
  const [destinationPath, setDestinationPath] = useState("");
  const [importMode, setImportMode] = useState<ImportMode>("merge");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [lastImportExport, setLastImportExport] = useState<ImportExportResult | null>(null);
  const [importExportBusy, setImportExportBusy] = useState(false);

  useEffect(() => {
    const loadNotebookPath = async () => {
      try {
        const path = await getNotebookPath();
        setNotebookPath(path);
        setDestinationPath(path ? `${path}.backup.md` : "");
      } catch (err) {
        setGlobalError(String(err));
      }
    };
    void loadNotebookPath();
  }, []);

  useEffect(() => {
    if (settings.message) setStatus(settings.message);
  }, [settings.message]);

  useEffect(() => {
    if (saved.error) setGlobalError(saved.error);
  }, [saved.error]);

  useEffect(() => {
    if (search.error) setGlobalError(search.error);
  }, [search.error]);

  useEffect(() => {
    if (mutations.error) setGlobalError(mutations.error);
  }, [mutations.error]);

  useEffect(() => {
    if (mutations.message) setStatus(mutations.message);
  }, [mutations.message]);

  useEffect(() => {
    if (compose.error) setGlobalError(compose.error);
  }, [compose.error]);

  const handleSearch = async () => {
    setGlobalError("");
    await search.search(search.searchText);
    if (!search.error) {
      setStatus("Query completed.");
    }
  };

  const handleSaveAiResult = async () => {
    if (!search.aiResult) return;
    setGlobalError("");
    const ok = await mutations.save(search.aiResult.raw_output);
    if (ok) {
      search.clearAiResult();
      setStatus("Saved AI result.");
    }
  };

  const handleDelete = async (timestamp: string) => {
    setGlobalError("");
    const ok = await mutations.remove(timestamp);
    if (ok) setStatus("Deleted entry.");
  };

  const handleUpdate = async (text: string, timestamp: string) => {
    setGlobalError("");
    const ok = await mutations.refreshAndUpdate(text, timestamp);
    if (ok) setStatus("Updated entry from fresh query.");
  };

  const handleComposeSave = async (content: string) => {
    setGlobalError("");
    const ok = await mutations.save(content);
    if (ok) setStatus("Saved composed sentence.");
  };

  const runPreviewImport = async () => {
    setImportExportBusy(true);
    setGlobalError("");
    try {
      const result = await previewImport(sourcePath.trim());
      setPreview(result);
      setStatus("Import preview ready.");
    } catch (err) {
      setGlobalError(String(err));
    } finally {
      setImportExportBusy(false);
    }
  };

  const runExport = async () => {
    setImportExportBusy(true);
    setGlobalError("");
    try {
      const result = await exportNotebook(destinationPath.trim());
      setLastImportExport(result);
      setStatus(`Notebook exported to ${result.notebookPath}`);
    } catch (err) {
      setGlobalError(String(err));
    } finally {
      setImportExportBusy(false);
    }
  };

  const runImport = async () => {
    setImportExportBusy(true);
    setGlobalError("");
    try {
      const result = await importNotebook(sourcePath.trim(), importMode);
      setLastImportExport(result);
      await saved.refresh();
      setStatus(`Import completed in ${result.mode} mode.`);
    } catch (err) {
      setGlobalError(String(err));
    } finally {
      setImportExportBusy(false);
    }
  };

  const renderTab = () => {
    switch (tab) {
      case "learn":
        return (
          <LearnView
            aiResult={search.aiResult}
            loadingQuery={search.loading}
            mutationBusy={mutations.busy}
            onSaveAiResult={handleSaveAiResult}
            onSearch={handleSearch}
            onSearchTextChange={(value) => search.setSearchText(value)}
            providerConfigured={settings.providerConfigured}
            savedDefinitions={saved.definitions}
            searchText={search.searchText}
          />
        );
      case "library":
        return (
          <LibraryView
            definitions={saved.definitions}
            mutationBusy={mutations.busy}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
          />
        );
      case "compose":
        return (
          <ComposeView
            currentWords={compose.currentWords}
            loading={compose.loading}
            mutationBusy={mutations.busy}
            onGenerate={compose.generate}
            onSaveSentence={async (content) => {
              const output = compose.result ? buildComposedSentenceMarkdown(compose.result) : content;
              await handleComposeSave(output);
            }}
            sentence={compose.result}
          />
        );
      case "flashCards":
        return (
          <FlashCardsView
            canGoNextGroup={flashDeck.canGoNextGroup}
            currentCard={flashDeck.currentCard}
            hasCards={flashDeck.cards.length > 0}
            isFlipped={flashDeck.isFlipped}
            onFlip={() => flashDeck.setIsFlipped(!flashDeck.isFlipped)}
            onMarkKnown={flashDeck.markKnown}
            onMarkUnknown={flashDeck.markUnknown}
            onNextCard={flashDeck.nextCard}
            onNextGroup={flashDeck.nextGroup}
            onPrevCard={flashDeck.prevCard}
            onRestartGroup={flashDeck.restartGroup}
            session={flashDeck.session}
          />
        );
      case "importExport":
        return (
          <ImportExportView
            busy={importExportBusy}
            destinationPath={destinationPath}
            lastResult={lastImportExport}
            mode={importMode}
            notebookPath={notebookPath}
            onDestinationPathChange={setDestinationPath}
            onExport={runExport}
            onImport={runImport}
            onModeChange={setImportMode}
            onPreview={runPreviewImport}
            onSourcePathChange={setSourcePath}
            preview={preview}
            sourcePath={sourcePath}
          />
        );
      case "settings":
        return (
          <SettingsView
            loading={settings.loading}
            onChange={(updater) => settings.setSettings((current) => updater(current))}
            onSave={async () => {
              await settings.persist();
            }}
            onTest={async () => {
              await settings.pingConnection();
            }}
            providerConfigured={settings.providerConfigured}
            saving={settings.saving}
            settings={settings.settings}
            testing={settings.testing}
          />
        );
      default:
        return null;
    }
  };

  return (
    <AppShell error={globalError} onTabChange={setTab} status={status} tab={tab}>
      {renderTab()}
    </AppShell>
  );
}

export default App;
