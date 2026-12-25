import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  MenuItem,
  IconButton,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Chip,
  Paper,
  Divider,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import CloseIcon from "@mui/icons-material/Close";
import ReceiptIcon from "@mui/icons-material/Receipt";
import DescriptionIcon from "@mui/icons-material/Description";
import { Counterparty, Document, DocumentType, FopDetails, ServiceItem, AppSettings } from "../types";
import { formatCurrencyUk } from "../utils/numberToWordsUk";
import { generateNextDocumentNumber, getTodayFormatted, getCurrentYear } from "../utils/documentUtils";

interface DocumentEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (doc: Document) => void;
  editingDoc: Document | null;
  initialType?: DocumentType;
  initialCounterpartyId?: string;
  counterparties: Counterparty[];
  existingDocuments: Document[];
  fopDetails: FopDetails;
  settings: AppSettings;
  layout?: "dialog" | "page";
}

export const DocumentEditorModal: React.FC<DocumentEditorModalProps> = ({
  open,
  onClose,
  onSave,
  editingDoc,
  initialType = "INVOICE",
  initialCounterpartyId,
  counterparties,
  existingDocuments,
  fopDetails,
  settings,
  layout = "dialog",
}) => {
  const [docType, setDocType] = useState<DocumentType>(initialType);
  const [docNumber, setDocNumber] = useState("");
  const [docDate, setDocDate] = useState(getTodayFormatted());
  const [selectedCounterpartyId, setSelectedCounterpartyId] = useState("");
  const [notes, setNotes] = useState(settings.defaultInvoiceNotes);
  const [actText, setActText] = useState(settings.defaultActText);
  const [includeSignature, setIncludeSignature] = useState(true);

  const [items, setItems] = useState<ServiceItem[]>([
    {
      id: "item-1",
      description: "Розробка та налаштування веб-сервісу",
      unit: "послуга",
      quantity: 1,
      price: 15000,
      amount: 15000,
    },
  ]);

  useEffect(() => {
    if (editingDoc) {
      setDocType(editingDoc.type);
      setDocNumber(editingDoc.number);
      setDocDate(editingDoc.date);
      setSelectedCounterpartyId(editingDoc.counterpartyId);
      setItems(editingDoc.items || []);
      setNotes(editingDoc.notes || settings.defaultInvoiceNotes);
      setActText(editingDoc.actText || settings.defaultActText);
      setIncludeSignature(editingDoc.includeSignature !== false);
    } else {
      const type = initialType;
      setDocType(type);
      setDocDate(getTodayFormatted());
      setNotes(settings.defaultInvoiceNotes);
      setActText(settings.defaultActText);
      setIncludeSignature(true);

      // Auto generate next number for current year
      const year = getCurrentYear();
      const num = generateNextDocumentNumber(existingDocuments, type, year);
      setDocNumber(num);

      if (initialCounterpartyId) {
        setSelectedCounterpartyId(initialCounterpartyId);
      } else if (counterparties.length > 0) {
        setSelectedCounterpartyId(counterparties[0].id);
      } else {
        setSelectedCounterpartyId("");
      }

      setItems([
        {
          id: `item-${Date.now()}`,
          description: "Надання інформаційно-консультаційних послуг",
          unit: "послуга",
          quantity: 1,
          price: 10000,
          amount: 10000,
        },
      ]);
    }
  }, [editingDoc, open, initialType, initialCounterpartyId]);

  const handleTypeChange = (newType: DocumentType) => {
    setDocType(newType);
    if (!editingDoc) {
      const year = getCurrentYear();
      const num = generateNextDocumentNumber(existingDocuments, newType, year);
      setDocNumber(num);
    }
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        description: "",
        unit: "послуга",
        quantity: 1,
        price: 0,
        amount: 0,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleItemChange = (id: string, field: keyof ServiceItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "price") {
            const q = parseFloat(updated.quantity as any) || 0;
            const p = parseFloat(updated.price as any) || 0;
            updated.amount = Math.round(q * p * 100) / 100;
          }
          return updated;
        }
        return item;
      })
    );
  };

  const totalAmount = items.reduce((sum, item) => sum + (item.amount || 0), 0);

  const handleSave = () => {
    if (!selectedCounterpartyId) return;

    const selectedCounterparty = counterparties.find((c) => c.id === selectedCounterpartyId);
    if (!selectedCounterparty) return;

    const year = parseInt(docNumber.split("-")[0], 10) || getCurrentYear();

    const newDoc: Document = {
      id: editingDoc ? editingDoc.id : `doc-${Date.now()}`,
      type: docType,
      number: docNumber.trim(),
      year: year,
      date: docDate.trim(),
      counterpartyId: selectedCounterpartyId,
      counterpartySnapshot: selectedCounterparty,
      fopSnapshot: fopDetails,
      items: items,
      totalAmount: totalAmount,
      notes: docType === "INVOICE" ? notes : undefined,
      actText: docType === "ACT" ? actText : undefined,
      includeSignature,
      createdAt: editingDoc ? editingDoc.createdAt : new Date().toISOString(),
    };

    onSave(newDoc);
    onClose();
  };

  const editorContent = (
    <>
      <DialogTitle className="flex justify-between items-center bg-slate-900 text-white p-4" sx={{ p: 2 }}>
        <span className="font-bold text-base flex items-center gap-2">
          {docType === "INVOICE" ? <ReceiptIcon /> : <DescriptionIcon />}
          {editingDoc ? "Редагування документа" : "Швидка виписка документа (<30 сек)"}
        </span>
        <IconButton onClick={onClose} size="small" sx={{ color: "white" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className="p-4 space-y-4" sx={{ p: 2 }}>
        {/* DOCUMENT TYPE & NUMBER & DATE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div>
            <Typography variant="caption" className="text-slate-500 font-semibold mb-1 block">
              Тип документа
            </Typography>
            <div className="flex gap-2">
              <Button
                variant={docType === "INVOICE" ? "contained" : "outlined"}
                color="primary"
                fullWidth
                size="small"
                onClick={() => handleTypeChange("INVOICE")}
              >
                Рахунок
              </Button>
              <Button
                variant={docType === "ACT" ? "contained" : "outlined"}
                color="secondary"
                fullWidth
                size="small"
                onClick={() => handleTypeChange("ACT")}
              >
                Акт
              </Button>
            </div>
          </div>

          <TextField
            label="Номер документа *"
            size="small"
            placeholder="2026-001"
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value)}
            helperText="Автоматичний номер за рік"
          />

          <TextField
            label="Дата *"
            size="small"
            placeholder="ДД.ММ.РРРР"
            value={docDate}
            onChange={(e) => setDocDate(e.target.value)}
            helperText="Формат ДД.ММ.РРРР"
          />
        </div>

        {/* COUNTERPARTY SELECTOR */}
        <Paper className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <Typography variant="subtitle2" className="font-bold text-slate-800 mb-2">
            Контрагент (Замовник / Покупець) *
          </Typography>
          {counterparties.length === 0 ? (
            <Typography variant="body2" className="text-red-500">
              Спочатку додайте хоча б одного контрагента у розділі "Контрагенти"!
            </Typography>
          ) : (
            <TextField
              select
              fullWidth
              size="small"
              value={selectedCounterpartyId}
              onChange={(e) => setSelectedCounterpartyId(e.target.value)}
            >
              {counterparties.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  <div className="flex justify-between items-center w-full gap-3">
                    <span className="font-semibold text-slate-900 truncate">{c.shortName || c.name}</span>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      ЄДРПОУ: {c.edrpou}{c.ipn ? ` · ІПН: ${c.ipn}` : ""}
                    </span>
                  </div>
                </MenuItem>
              ))}
            </TextField>
          )}
        </Paper>

        {/* SERVICE ITEMS TABLE */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <Typography variant="subtitle2" className="font-bold text-slate-800">
              Перелік послуг / робіт
            </Typography>
            <Button size="small" startIcon={<AddIcon />} onClick={handleAddItem}>
              Додати позицію
            </Button>
          </div>

          <Table className="border border-slate-200 rounded">
            <TableHead className="bg-slate-100">
              <TableRow>
                <TableCell className="font-bold py-2 text-xs">Опис послуги / роботи</TableCell>
                <TableCell className="font-bold py-2 text-xs w-24">Од.</TableCell>
                <TableCell className="font-bold py-2 text-xs w-20">К-сть</TableCell>
                <TableCell className="font-bold py-2 text-xs w-[168px]">Ціна, грн</TableCell>
                <TableCell className="font-bold py-2 text-xs w-28 align-right">Сума, грн</TableCell>
                <TableCell className="py-2 w-10"></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="p-2">
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Назва послуги"
                      value={item.description}
                      onChange={(e) => handleItemChange(item.id, "description", e.target.value)}
                    />
                  </TableCell>
                  <TableCell className="p-2">
                    <TextField
                      size="small"
                      value={item.unit}
                      onChange={(e) => handleItemChange(item.id, "unit", e.target.value)}
                    />
                  </TableCell>
                  <TableCell className="p-2">
                    <TextField
                      type="number"
                      size="small"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(item.id, "quantity", parseFloat(e.target.value) || 0)}
                    />
                  </TableCell>
                  <TableCell className="p-2">
                    <TextField
                      type="number"
                      size="small"
                      value={item.price}
                      onChange={(e) => handleItemChange(item.id, "price", parseFloat(e.target.value) || 0)}
                    />
                  </TableCell>
                  <TableCell className="p-2 tabular-nums font-semibold text-slate-900 align-middle text-right">
                    {formatCurrencyUk(item.amount)}
                  </TableCell>
                  <TableCell className="p-2 text-center">
                    <IconButton size="small" color="error" onClick={() => handleRemoveItem(item.id)} disabled={items.length <= 1}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex justify-end items-center mt-3 p-3 bg-slate-900 text-white rounded-lg">
            <span className="text-sm font-medium mr-4">ВСЬОГО ДО СПЛАТИ:</span>
            <span className="text-xl font-bold tabular-nums">{formatCurrencyUk(totalAmount)}</span>
          </div>
        </div>

        {/* EXTRA CLAUSES */}
        {docType === "INVOICE" ? (
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Примітка до рахунку"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        ) : (
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Стандартний текст акта наданих послуг"
            value={actText}
            onChange={(e) => setActText(e.target.value)}
          />
        )}

        <FormControlLabel
          control={
            <Checkbox
              checked={includeSignature}
              onChange={(e) => setIncludeSignature(e.target.checked)}
              color="primary"
            />
          }
          label={
            <span className="text-sm text-slate-700">
              Додавати підпис ФОП у документ
              {!fopDetails.signatureDataUrl && (
                <span className="text-xs text-slate-400 ml-2">
                  (намалюйте підпис у розділі «Налаштування»)
                </span>
              )}
            </span>
          }
        />
      </DialogContent>

      <DialogActions className="p-4 border-t border-slate-200" sx={{ p: 2 }}>
        <Button onClick={onClose} color="inherit">
          Скасувати
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          color="primary"
          disabled={!docNumber || !selectedCounterpartyId || items.length === 0}
        >
          Зберегти документ
        </Button>
      </DialogActions>
    </>
  );

  if (layout === "page") {
    return <div className="w-full bg-white">{editorContent}</div>;
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      {editorContent}
    </Dialog>
  );
};
