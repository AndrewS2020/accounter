import React, { useState, useEffect } from "react";
import { Alert } from "@mui/material";
import { X, Download, Printer, Loader2 } from "lucide-react";
import { Document } from "../types";
import { DocumentPrintLayout } from "./DocumentPrintLayout";
import { downloadDocumentPdf } from "../utils/downloadDocumentPdf";

interface DocumentModalPdfProps {
  open: boolean;
  onClose: () => void;
  document: Document | null;
  fallbackSignature?: string;
}

export const DocumentModalPdf: React.FC<DocumentModalPdfProps> = ({
  open,
  onClose,
  document: doc,
  fallbackSignature,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !doc) return null;

  const isInvoice = doc.type === "INVOICE";

  const handleDownloadDocx = async () => {
    try {
      setDownloading(true);
      setErrorMsg(null);
      await downloadDocumentPdf(doc, fallbackSignature);
    } catch (err: any) {
      console.error("DOCX generation failed:", err);
      setErrorMsg(err?.message || "Помилка генерації DOCX.");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/45 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[920px] max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden">
        {/* CLEAN MODERN HEADER */}
        <header className="shrink-0 px-5 py-3 border-b border-slate-200 bg-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[12px] font-medium shrink-0 ${
                isInvoice ? "bg-blue-50 text-blue-700" : "bg-indigo-50 text-indigo-700"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isInvoice ? "bg-blue-500" : "bg-indigo-500"
                }`}
              />
              {isInvoice ? "Рахунок" : "Акт"}
            </span>
            <span className="text-[14px] font-semibold text-slate-900 tabular-nums truncate">
              № {doc.number}
            </span>
            <span className="text-[12.5px] text-slate-400 tabular-nums hidden sm:inline">
              від {doc.date}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium px-3 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Друк</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadDocx}
              disabled={downloading}
              className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-[12.5px] font-medium px-3 transition-colors cursor-pointer"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>DOCX</span>
            </button>

            <div className="w-px h-5 bg-slate-200 mx-0.5" />

            <button
              type="button"
              onClick={onClose}
              title="Закрити (Esc)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* DOCUMENT CANVAS */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-slate-100/80 p-5 sm:p-7">
          {errorMsg && (
            <Alert severity="error" className="mb-4 max-w-[800px] mx-auto" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          <div className="max-w-[800px] mx-auto shadow-md shadow-slate-900/5 rounded-sm overflow-hidden">
            <DocumentPrintLayout document={doc} fallbackSignature={fallbackSignature} />
          </div>
        </div>
      </div>
    </div>
  );
};
