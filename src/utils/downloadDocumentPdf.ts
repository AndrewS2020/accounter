import { Document } from "../types";
import { generateDocumentDocxBlob } from "./docxGenerator";

export async function downloadDocumentPdf(doc: Document): Promise<void> {
  const blob = await generateDocumentDocxBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  const prefix = doc.type === "INVOICE" ? "Rakhunok" : "Akt";
  link.href = url;
  link.download = `${prefix}_${String(doc.number).replace(/[^\w.-]/g, "_")}.docx`;
  window.document.body.appendChild(link);
  link.click();
  window.document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
