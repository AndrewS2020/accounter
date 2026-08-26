import React, { useRef, useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, IconButton, CircularProgress, Alert } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import { Document } from "../types";
import { DocumentPrintLayout } from "./DocumentPrintLayout";
import { downloadDocumentPdf } from "../utils/downloadDocumentPdf";

interface DocumentModalPdfProps {
  open: boolean;
  onClose: () => void;
  document: Document | null;
}

export const DocumentModalPdf: React.FC<DocumentModalPdfProps> = ({ open, onClose, document: doc }) => {
  const [downloading, setDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!doc) return null;

  const isInvoice = doc.type === "INVOICE";

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      setErrorMsg(null);
      await downloadDocumentPdf(doc);
    } catch (err: any) {
      console.error("PDF generation failed:", err);
      setErrorMsg(err?.message || "Помилка генерації DOCX.");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle className="flex justify-between items-center bg-slate-900 text-white px-4 py-3">
        <span className="text-base font-semibold">
            Перегляд документа: {isInvoice ? "Рахунок" : "Акт"} № {doc.number}
        </span>
        <IconButton onClick={onClose} size="small" sx={{ color: "white" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className="p-4 bg-slate-100 overflow-y-auto max-h-[80vh]">
        {errorMsg && (
          <Alert severity="error" className="mb-4" onClose={() => setErrorMsg(null)}>
            {errorMsg}
          </Alert>
        )}

        <div className="shadow-lg rounded overflow-hidden">
          <DocumentPrintLayout document={doc} />
        </div>
      </DialogContent>

      <DialogActions className="bg-slate-50 px-4 py-3 border-t border-slate-200 justify-between">
        <Button onClick={onClose} color="inherit">
          Закрити
        </Button>

        <div className="flex gap-2">
          <Button
            variant="outlined"
            color="primary"
            startIcon={<PrintIcon />}
            onClick={handlePrint}
          >
            Друкувати
          </Button>

          <Button
            variant="contained"
            color="primary"
            startIcon={downloading ? <CircularProgress size={20} color="inherit" /> : <DownloadIcon />}
            onClick={handleDownloadPdf}
            disabled={downloading}
          >
            Скачать DOCX
          </Button>
        </div>
      </DialogActions>
    </Dialog>
  );
};
