import React, { useState, useRef, useEffect } from "react";
import {
  Plus,
  Search,
  Eye,
  Download,
  Copy,
  Pencil,
  Trash2,
  FileText,
  FileCheck2,
  ChevronDown,
  X,
} from "lucide-react";
import { Counterparty, Document, DocumentType, FopDetails, AppSettings } from "../types";
import { formatCurrencyUk } from "../utils/numberToWordsUk";
import { DocumentModalPdf } from "./DocumentModalPdf";
import { DocumentEditorModal } from "./DocumentEditorModal";
import { downloadDocumentPdf } from "../utils/downloadDocumentPdf";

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

interface DocumentsViewProps {
  documents: Document[];
  counterparties: Counterparty[];
  fopDetails: FopDetails;
  settings: AppSettings;
  onSaveDocument: (doc: Document) => void;
  onDeleteDocument: (id: string) => void;
  documentRoute: DocumentRoute | null;
  onOpenNewDocument: (type: DocumentType, counterpartyId?: string) => void;
  onOpenEditDocument: (documentId: string) => void;
  onCloseDocumentRoute: () => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  counterparties,
  fopDetails,
  settings,
  onSaveDocument,
  onDeleteDocument,
  documentRoute,
  onOpenNewDocument,
  onOpenEditDocument,
  onCloseDocumentRoute,
}) => {
  const [filterType, setFilterType] = useState<"ALL" | DocumentType>("ALL");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  const handleOpenNewDoc = (type: DocumentType) => {
    setMenuOpen(false);
    onOpenNewDocument(type);
  };

  const handleDuplicateDoc = (doc: Document) => {
    const duplicated: Document = {
      ...doc,
      id: `doc-${Date.now()}`,
      number: `${doc.number}-копія`,
      date: new Date().toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
      createdAt: new Date().toISOString(),
    };
    onSaveDocument(duplicated);
  };

  const handleViewPdf = (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewOpen(true);
  };

  const handleDownloadPdfDirect = async (doc: Document) => {
    try {
      await downloadDocumentPdf(doc, fopDetails.signatureDataUrl);
    } catch (err) {
      console.error("DOCX download error:", err);
      alert(err instanceof Error ? err.message : "Не вдалося створити DOCX");
    }
  };

  const invoiceCount = documents.filter((d) => d.type === "INVOICE").length;
  const actCount = documents.filter((d) => d.type === "ACT").length;

  const filteredDocs = documents.filter((doc) => {
    if (filterType !== "ALL" && doc.type !== filterType) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const numMatch = doc.number.toLowerCase().includes(q);
      const cpMatch = (doc.counterpartySnapshot.name || "").toLowerCase().includes(q);
      const shortMatch = (doc.counterpartySnapshot.shortName || "").toLowerCase().includes(q);
      const edrpouMatch = (doc.counterpartySnapshot.edrpou || "").toLowerCase().includes(q);
      const dateMatch = doc.date.includes(q);
      return numMatch || cpMatch || shortMatch || edrpouMatch || dateMatch;
    }
    return true;
  });

  const filteredTotal = filteredDocs.reduce((sum, d) => sum + (Number(d.totalAmount) || 0), 0);

  if (documentRoute) {
    const editingDoc =
      documentRoute.kind === "edit"
        ? documents.find((doc) => doc.id === documentRoute.documentId) || null
        : null;

    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        <DocumentEditorModal
          open
          layout="page"
          onClose={onCloseDocumentRoute}
          onSave={onSaveDocument}
          editingDoc={editingDoc}
          initialType={documentRoute.kind === "new" ? documentRoute.type : editingDoc?.type}
          initialCounterpartyId={
            documentRoute.kind === "new" ? documentRoute.counterpartyId : undefined
          }
          counterparties={counterparties}
          existingDocuments={documents}
          fopDetails={fopDetails}
          settings={settings}
        />
      </div>
    );
  }

  const tabs: Array<{ id: "ALL" | DocumentType; label: string; count: number }> = [
    { id: "ALL", label: "Всі", count: documents.length },
    { id: "INVOICE", label: "Рахунки", count: invoiceCount },
    { id: "ACT", label: "Акти", count: actCount },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      {/* COMPACT TOP TOOLBAR */}
      <header className="shrink-0 px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-4 min-w-0">
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Документи
          </h1>

          {/* SEGMENTED FILTER */}
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200/70">
            {tabs.map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* SEARCH */}
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук..."
              className="w-full h-8 pl-8 pr-7 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Очистити пошук"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* CREATE DROPDOWN */}
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium px-3 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span>Створити</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white border border-slate-200 shadow-lg shadow-slate-900/10 py-1 z-30">
                <button
                  type="button"
                  onClick={() => handleOpenNewDoc("INVOICE")}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer text-left"
                >
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Рахунок на оплату</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenNewDoc("ACT")}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer text-left"
                >
                  <FileCheck2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>Акт наданих послуг</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* FULL-HEIGHT TABLE */}
      <div className="flex-1 min-h-0 overflow-auto bg-white">
        {filteredDocs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-16">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <FileText className="w-6 h-6" strokeWidth={1.6} />
            </div>
            <div className="text-sm font-medium text-slate-800">Документів не знайдено</div>
            <div className="text-xs text-slate-500 mt-1 max-w-xs">
              Створіть перший рахунок або акт кнопкою «Створити» зверху
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                <th className="py-2.5 pl-6 pr-3 whitespace-nowrap w-[116px]">Тип</th>
                <th className="py-2.5 px-3 whitespace-nowrap w-[124px]">Номер</th>
                <th className="py-2.5 px-3 whitespace-nowrap w-[112px]">Дата</th>
                <th className="py-2.5 px-3">Контрагент</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap w-[148px]">Сума</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap w-[184px]">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => {
                const isInvoice = doc.type === "INVOICE";
                const cpTitle = doc.counterpartySnapshot.shortName?.trim() || doc.counterpartySnapshot.name;
                const cpSub = doc.counterpartySnapshot.edrpou
                  ? `ЄДРПОУ ${doc.counterpartySnapshot.edrpou}`
                  : doc.counterpartySnapshot.name;

                return (
                  <tr
                    key={doc.id}
                    onClick={() => handleViewPdf(doc)}
                    className="group hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    {/* TYPE */}
                    <td className="py-3 pl-6 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[12px] font-medium ${
                          isInvoice
                            ? "bg-blue-50 text-blue-700"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isInvoice ? "bg-blue-500" : "bg-indigo-500"
                          }`}
                        />
                        {isInvoice ? "Рахунок" : "Акт"}
                      </span>
                    </td>

                    {/* NUMBER */}
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums text-[13px] font-semibold text-slate-900">
                      {doc.number}
                    </td>

                    {/* DATE */}
                    <td className="py-3 px-3 whitespace-nowrap tabular-nums text-[13px] text-slate-500">
                      {doc.date}
                    </td>

                    {/* COUNTERPARTY */}
                    <td className="py-3 px-3 min-w-[200px] max-w-0">
                      <div className="text-[13px] font-medium text-slate-900 truncate">
                        {cpTitle}
                      </div>
                      <div className="text-[11.5px] text-slate-400 truncate tabular-nums">
                        {cpSub}
                      </div>
                    </td>

                    {/* AMOUNT */}
                    <td className="py-3 px-3 text-right whitespace-nowrap tabular-nums text-[13.5px] font-semibold text-slate-900">
                      {formatCurrencyUk(doc.totalAmount)}
                    </td>

                    {/* ACTIONS */}
                    <td
                      className="py-3 pl-3 pr-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleViewPdf(doc)}
                          title="Перегляд"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdfDirect(doc)}
                          title="Скачати DOCX"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Download className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDoc(doc)}
                          title="Дублювати"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Copy className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditDocument(doc.id)}
                          title="Редагувати"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Видалити документ № ${doc.number}?`)) {
                              onDeleteDocument(doc.id);
                            }
                          }}
                          title="Видалити"
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-[15px] h-[15px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* BOTTOM SUMMARY STATUS BAR */}
      <footer className="shrink-0 px-6 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-[12px] text-slate-500">
        <div className="tabular-nums">
          Показано <span className="font-semibold text-slate-700">{filteredDocs.length}</span> з{" "}
          <span className="font-semibold text-slate-700">{documents.length}</span>
        </div>
        <div className="tabular-nums">
          Разом:{" "}
          <span className="font-semibold text-slate-900">
            {formatCurrencyUk(filteredTotal)}
          </span>
        </div>
      </footer>

      {/* PREVIEW MODAL */}
      <DocumentModalPdf
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        document={previewDoc}
        fallbackSignature={fopDetails.signatureDataUrl}
      />
    </div>
  );
};
