import React, { useState, useEffect, useRef } from "react";
import { ThemeProvider, createTheme, CssBaseline, Button, IconButton } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import ReceiptIcon from "@mui/icons-material/Receipt";
import PeopleIcon from "@mui/icons-material/People";
import SettingsIcon from "@mui/icons-material/Settings";
import AddIcon from "@mui/icons-material/Add";
import { AppData, Counterparty, Document, DocumentType, FopDetails, AppSettings } from "./types";
import { loadAppData, getInitialSyncState, persistAppData, fetchServerData, saveServerData } from "./utils/idbStorage";
import { SidebarNavigation, NavTab } from "./components/SidebarNavigation";
import { CounterpartiesView } from "./components/CounterpartiesView";
import { DocumentsView } from "./components/DocumentsView";
import { SettingsView } from "./components/SettingsView";

type DocumentRoute =
  | {
  type: DocumentType;
  counterpartyId?: string;
  kind: "new";
}
  | {
  kind: "edit";
  documentId: string;
};

const getDocumentRoute = (): DocumentRoute | null => {
  const editMatch = window.location.pathname.match(/^\/documents\/([^/]+)\/edit$/);
  if (editMatch) return { kind: "edit", documentId: decodeURIComponent(editMatch[1]) };

  if (window.location.pathname !== "/documents/new") return null;

  const params = new URLSearchParams(window.location.search);
  const type = params.get("type") === "ACT" ? "ACT" : "INVOICE";
  return { kind: "new", type, counterpartyId: params.get("counterpartyId") || undefined };
};

const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#2563eb", // Vibrant Blue
      light: "#60a5fa",
      dark: "#1d4ed8",
    },
    secondary: {
      main: "#4f46e5", // Indigo
    },
    background: {
      default: "#f8fafc", // Very soft cool slate background
      paper: "#ffffff",
    },
  },
  typography: {
    fontFamily: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"].join(","),
  },
  shape: {
    borderRadius: 12,
  },
});

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => getInitialSyncState());
  const [currentTab, setCurrentTab] = useState<NavTab>("documents");
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [documentRoute, setDocumentRoute] = useState<DocumentRoute | null>(() => getDocumentRoute());
  const hasLoadedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // Load from server JSON DB first; fall back to IndexedDB/localStorage if unavailable or empty
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const serverResult = await fetchServerData();
      if (cancelled) return;

      if (serverResult.available && serverResult.data) {
        setAppData(serverResult.data);
        await persistAppData(serverResult.data);
      } else {
        const localData = await loadAppData();
        if (cancelled) return;
        setAppData(localData);
        if (serverResult.available) {
          await saveServerData(localData);
        }
      }
      hasLoadedRef.current = true;
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-save data to IndexedDB/localStorage and server JSON file on every change
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    persistAppData(appData);

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveServerData(appData);
    }, 250);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [appData]);

  useEffect(() => {
    const handlePopState = () => {
      setDocumentRoute(getDocumentRoute());
      if (window.location.pathname.startsWith("/documents")) setCurrentTab("documents");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const openNewDocumentRoute = (type: DocumentType, counterpartyId?: string) => {
    const params = new URLSearchParams({ type });
    if (counterpartyId) params.set("counterpartyId", counterpartyId);
    window.history.pushState(null, "", `/documents/new?${params.toString()}`);
    setCurrentTab("documents");
    setDocumentRoute({ kind: "new", type, counterpartyId });
  };

  const openEditDocumentRoute = (documentId: string) => {
    window.history.pushState(null, "", `/documents/${encodeURIComponent(documentId)}/edit`);
    setCurrentTab("documents");
    setDocumentRoute({ kind: "edit", documentId });
  };

  const closeDocumentRoute = () => {
    window.history.replaceState(null, "", "/documents");
    setDocumentRoute(null);
  };

  // Handlers for Counterparties
  const handleAddCounterparty = (cpData: Omit<Counterparty, "id" | "createdAt">) => {
    const newCp: Counterparty = {
      ...cpData,
      id: `cnt-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      counterparties: [newCp, ...prev.counterparties],
    }));
  };

  const handleEditCounterparty = (updatedCp: Counterparty) => {
    setAppData((prev) => ({
      ...prev,
      counterparties: prev.counterparties.map((c) => (c.id === updatedCp.id ? updatedCp : c)),
      // also update snapshot in documents if needed
      documents: prev.documents.map((d) =>
        d.counterpartyId === updatedCp.id ? { ...d, counterpartySnapshot: updatedCp } : d
      ),
    }));
  };

  const handleDeleteCounterparty = (id: string) => {
    setAppData((prev) => ({
      ...prev,
      counterparties: prev.counterparties.filter((c) => c.id !== id),
    }));
  };

  // Handlers for Documents
  const handleSaveDocument = (doc: Document) => {
    setAppData((prev) => {
      const exists = prev.documents.some((d) => d.id === doc.id);
      let updatedDocs: Document[];
      if (exists) {
        updatedDocs = prev.documents.map((d) => (d.id === doc.id ? doc : d));
      } else {
        updatedDocs = [doc, ...prev.documents];
      }
      return {
        ...prev,
        documents: updatedDocs,
      };
    });
  };

  const handleDeleteDocument = (id: string) => {
    setAppData((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  };

  // Handlers for FOP & Settings
  const handleUpdateFopDetails = (fop: FopDetails) => {
    setAppData((prev) => ({ ...prev, fopDetails: fop }));
  };

  const handleUpdateSettings = (settings: AppSettings) => {
    setAppData((prev) => ({ ...prev, settings }));
  };

  const handleCreateDocForCounterparty = (counterpartyId: string, docType: DocumentType) => {
    openNewDocumentRoute(docType, counterpartyId);
  };

  const handleNewDocFromSidebar = () => {
    openNewDocumentRoute("INVOICE");
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <div className="flex flex-col lg:flex-row lg:h-screen bg-white lg:overflow-hidden font-sans">
        {/* SIDEBAR NAVIGATION */}
        <SidebarNavigation
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onNewDoc={handleNewDocFromSidebar}
          counterpartiesCount={appData.counterparties.length}
          documentsCount={appData.documents.length}
        />

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-white overflow-hidden">
          {/* MOBILE HEADER BAR */}
          <div className="lg:hidden flex justify-between items-center bg-slate-900 text-white px-4 py-3">
            <span className="font-semibold text-sm">Accounter</span>
            <Button
              size="small"
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={handleNewDocFromSidebar}
              className="text-xs font-semibold"
            >
              Документ
            </Button>
          </div>

          {/* TAB 1: COUNTERPARTIES (Контрагенти) */}
          {currentTab === "counterparties" && (
            <CounterpartiesView
              counterparties={appData.counterparties}
              onAddCounterparty={handleAddCounterparty}
              onEditCounterparty={handleEditCounterparty}
              onDeleteCounterparty={handleDeleteCounterparty}
              onCreateDocForCounterparty={handleCreateDocForCounterparty}
            />
          )}

          {/* TAB 2: DOCUMENTS (Документи) */}
          {currentTab === "documents" && (
            <DocumentsView
              documents={appData.documents}
              counterparties={appData.counterparties}
              fopDetails={appData.fopDetails}
              settings={appData.settings}
              onSaveDocument={handleSaveDocument}
              onDeleteDocument={handleDeleteDocument}
              documentRoute={documentRoute}
              onOpenNewDocument={openNewDocumentRoute}
              onOpenEditDocument={openEditDocumentRoute}
              onCloseDocumentRoute={closeDocumentRoute}
            />
          )}

          {/* TAB 3: SETTINGS (Налаштування) */}
          {currentTab === "settings" && (
            <SettingsView
              fopDetails={appData.fopDetails}
              settings={appData.settings}
              appData={appData}
              onUpdateFopDetails={handleUpdateFopDetails}
              onUpdateSettings={handleUpdateSettings}
              onImportAppData={setAppData}
              fileHandle={fileHandle}
              onSetFileHandle={setFileHandle}
            />
          )}
        </main>
      </div>
    </ThemeProvider>
  );
}

