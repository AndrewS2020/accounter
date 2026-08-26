import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  InputAdornment,
  Tooltip,
  Chip,
  Tabs,
  Tab,
  Box,
  Menu,
  MenuItem,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DownloadIcon from "@mui/icons-material/Download";
import FileCopyIcon from "@mui/icons-material/FileCopy";
import ReceiptIcon from "@mui/icons-material/Receipt";
import DescriptionIcon from "@mui/icons-material/Description";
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

  // Menu for "Новий документ" button
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  // PDF Preview Modal state
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleOpenNewDoc = (type: DocumentType) => {
    setAnchorEl(null);
    onOpenNewDocument(type);
  };

  const handleEditDoc = (doc: Document) => {
    onOpenEditDocument(doc.id);
  };

  const handleDuplicateDoc = (doc: Document) => {
    const year = new Date().getFullYear();
    const duplicated: Document = {
      ...doc,
      id: `doc-${Date.now()}`,
      number: `${doc.number}-копія`,
      date: new Date().toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" }),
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
      await downloadDocumentPdf(doc);
    } catch (err) {
      console.error("PDF download error:", err);
      alert(err instanceof Error ? err.message : "Не вдалося створити PDF");
    }
  };

  const filteredDocs = documents.filter((doc) => {
    if (filterType !== "ALL" && doc.type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      const numMatch = doc.number.toLowerCase().includes(q);
      const cpMatch = doc.counterpartySnapshot.name.toLowerCase().includes(q);
      const dateMatch = doc.date.includes(q);
      return numMatch || cpMatch || dateMatch;
    }
    return true;
  });

  if (documentRoute) {
    const editingDoc = documentRoute.kind === "edit"
      ? documents.find((doc) => doc.id === documentRoute.documentId) || null
      : null;

    return (
      <DocumentEditorModal
        open
        layout="page"
        onClose={onCloseDocumentRoute}
        onSave={onSaveDocument}
        editingDoc={editingDoc}
        initialType={documentRoute.kind === "new" ? documentRoute.type : editingDoc?.type}
        initialCounterpartyId={documentRoute.kind === "new" ? documentRoute.counterpartyId : undefined}
        counterparties={counterparties}
        existingDocuments={documents}
        fopDetails={fopDetails}
        settings={settings}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <Typography variant="h5" component="h1" className="font-bold text-slate-900 flex items-center gap-2">
            <ReceiptIcon className="text-blue-600" /> Документи ({documents.length})
          </Typography>
          <Typography variant="body2" className="text-slate-500 mt-1">
            Виписка рахунків на оплату та актів наданих послуг у форматі ФОП України
          </Typography>
        </div>

        <div>
          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={<AddIcon />}
            onClick={(e) => setAnchorEl(e.currentTarget)}
            className="shadow-md font-bold px-4 py-2"
          >
            Новий документ
          </Button>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
          >
            <MenuItem onClick={() => handleOpenNewDoc("INVOICE")}>
              <ReceiptIcon className="mr-2 text-blue-600" /> Рахунок на оплату
            </MenuItem>
            <MenuItem onClick={() => handleOpenNewDoc("ACT")}>
              <DescriptionIcon className="mr-2 text-indigo-600" /> Акт наданих послуг
            </MenuItem>
          </Menu>
        </div>
      </div>

      {/* FILTER TABS & SEARCH */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <Tabs
              value={filterType}
              onChange={(_, val) => setFilterType(val)}
              indicatorColor="primary"
              textColor="primary"
            >
              <Tab label={`Всі (${documents.length})`} value="ALL" />
              <Tab label={`Рахунки (${documents.filter((d) => d.type === "INVOICE").length})`} value="INVOICE" />
              <Tab label={`Акти (${documents.filter((d) => d.type === "ACT").length})`} value="ACT" />
            </Tabs>

            <TextField
              size="small"
              placeholder="Пошук за номером, контрагентом чи датою..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-80"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon className="text-slate-400" />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* TABLE OF DOCUMENTS */}
      <TableContainer component={Paper} className="border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <Table>
          <TableHead className="bg-slate-50">
            <TableRow>
              <TableCell className="font-bold text-slate-700">Тип</TableCell>
              <TableCell className="font-bold text-slate-700">Номер</TableCell>
              <TableCell className="font-bold text-slate-700">Дата</TableCell>
              <TableCell className="font-bold text-slate-700">Контрагент</TableCell>
              <TableCell align="right" className="font-bold text-slate-700">Сумма</TableCell>
              <TableCell align="right" className="font-bold text-slate-700">Дії</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredDocs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" className="py-12 text-slate-400">
                  <DescriptionIcon style={{ fontSize: 48 }} className="mb-2 text-slate-300 opacity-50" />
                  <Typography variant="body1">Документів не знайдено</Typography>
                  <Typography variant="body2" className="text-slate-400 mt-1">
                    Створіть свій перший документ за допомогою кнопки "Новий документ" або у чаті з ІІ-асистентом
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredDocs.map((doc) => (
                <TableRow key={doc.id} hover className="transition-colors">
                  <TableCell>
                    {doc.type === "INVOICE" ? (
                      <Chip label="Рахунок" size="small" color="primary" variant="outlined" className="font-semibold" />
                    ) : (
                      <Chip label="Акт" size="small" color="secondary" variant="outlined" className="font-semibold" />
                    )}
                  </TableCell>
                  <TableCell className="font-mono font-bold text-slate-900">{doc.number}</TableCell>
                  <TableCell className="text-slate-700 font-medium text-xs">{doc.date}</TableCell>
                  <TableCell className="font-medium text-slate-900 text-xs">
                    {doc.counterpartySnapshot.name}
                  </TableCell>
                  <TableCell align="right" className="font-mono font-bold text-slate-900 text-sm">
                    {formatCurrencyUk(doc.totalAmount)}
                  </TableCell>
                  <TableCell align="right">
                    <div className="flex justify-end gap-1">
                      <Tooltip title="Просмотр PDF">
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<VisibilityIcon />}
                          onClick={() => handleViewPdf(doc)}
                          className="text-xs py-0 px-2"
                        >
                          Просмотр
                        </Button>
                      </Tooltip>

                      <Tooltip title="Скачать PDF">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleDownloadPdfDirect(doc)}
                        >
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Дублювати">
                        <IconButton
                          size="small"
                          color="default"
                          onClick={() => handleDuplicateDoc(doc)}
                        >
                          <FileCopyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Редагувати">
                        <IconButton size="small" onClick={() => handleEditDoc(doc)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Видалити">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => {
                            if (confirm(`Видалити документ № ${doc.number}?`)) {
                              onDeleteDocument(doc.id);
                            }
                          }}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* PDF PREVIEW MODAL */}
      <DocumentModalPdf
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        document={previewDoc}
      />
    </div>
  );
};
