import type { ReactNode } from "react";

export type AppTab = "learn" | "library" | "flashCards" | "compose" | "importExport" | "settings";

interface Props {
  tab: AppTab;
  onTabChange: (tab: AppTab) => void;
  status: string;
  error: string;
  children: ReactNode;
}

const TABS: Array<{ id: AppTab; label: string }> = [
  { id: "learn", label: "Learn" },
  { id: "library", label: "Library" },
  { id: "flashCards", label: "Flash Cards" },
  { id: "compose", label: "Compose" },
  { id: "importExport", label: "Import/Export" },
  { id: "settings", label: "Settings" },
];

export function AppShell({ tab, onTabChange, status, error, children }: Props) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <h1>Word4You</h1>
        <p className="subtitle">Desktop Edition</p>
        <nav>
          {TABS.map((item) => (
            <button
              className={`tab ${tab === item.id ? "active" : ""}`}
              key={item.id}
              onClick={() => onTabChange(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="content">
        {status && <div className="status-banner">{status}</div>}
        {error && <div className="error-banner">{error}</div>}
        {children}
      </main>
    </div>
  );
}
