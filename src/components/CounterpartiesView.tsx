import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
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
  Box,
  Divider,
  Stack,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ReceiptIcon from "@mui/icons-material/Receipt";
import DescriptionIcon from "@mui/icons-material/Description";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import ApartmentIcon from "@mui/icons-material/Apartment";
import { Counterparty, DocumentType } from "../types";

interface CounterpartiesViewProps {
  counterparties: Counterparty[];
  onAddCounterparty: (counterparty: Omit<Counterparty, "id" | "createdAt">) => void;
  onEditCounterparty: (counterparty: Counterparty) => void;
  onDeleteCounterparty: (id: string) => void;
  onCreateDocForCounterparty: (counterpartyId: string, docType: DocumentType) => void;
}

interface FormState {
  name: string;
  shortName: string;
  edrpou: string;
  ipn: string;
  address: string;
  actualAddress: string;
  contactPerson: string;
  phone: string;
  email: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  shortName: "",
  edrpou: "",
  ipn: "",
  address: "",
  actualAddress: "",
  contactPerson: "",
  phone: "",
  email: "",
};

const toForm = (item: Counterparty): FormState => ({
  name: item.name,
  shortName: item.shortName || "",
  edrpou: item.edrpou,
  ipn: item.ipn || "",
  address: item.address,
  actualAddress: item.actualAddress || "",
  contactPerson: item.contactPerson,
  phone: item.phone || "",
  email: item.email || "",
});

const displayName = (item: Counterparty) => item.shortName?.trim() || item.name;

// Section label for the business-style dialog
const SectionLabel: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div className="flex items-center gap-1.5 mt-1 mb-0.5">
    <span style={{ color: "#2563eb", display: "flex", alignItems: "center" }}>{icon}</span>
    <Typography
      variant="subtitle2"
      sx={{ fontWeight: 700, color: "#334155", textTransform: "uppercase", fontSize: 11, letterSpacing: 0.5 }}
    >
      {title}
    </Typography>
  </div>
);

export const CounterpartiesView: React.FC<CounterpartiesViewProps> = ({
  counterparties,
  onAddCounterparty,
  onEditCounterparty,
  onDeleteCounterparty,
  onCreateDocForCounterparty,
}) => {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Counterparty | null>(null);
  const [formData, setFormData] = useState<FormState>(EMPTY_FORM);

  const handleOpenDialog = (item?: Counterparty) => {
    if (item) {
      setEditingItem(item);
      setFormData(toForm(item));
    } else {
      setEditingItem(null);
      setFormData(EMPTY_FORM);
    }
    setDialogOpen(true);
  };

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = () => {
    if (!formData.name.trim()) return;

    const payload = {
      name: formData.name.trim(),
      shortName: formData.shortName.trim() || undefined,
      edrpou: formData.edrpou.trim(),
      ipn: formData.ipn.trim() || undefined,
      address: formData.address.trim(),
      actualAddress: formData.actualAddress.trim() || undefined,
      contactPerson: formData.contactPerson.trim(),
      phone: formData.phone.trim() || undefined,
      email: formData.email.trim() || undefined,
    };

    if (editingItem) {
      onEditCounterparty({ ...editingItem, ...payload });
    } else {
      onAddCounterparty(payload);
    }

    setDialogOpen(false);
  };

  const filtered = counterparties.filter((c) => {
    const q = search.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.shortName || "").toLowerCase().includes(q) ||
      c.edrpou.toLowerCase().includes(q) ||
      (c.ipn || "").toLowerCase().includes(q) ||
      c.contactPerson.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <Typography variant="h5" component="h1" className="font-bold text-slate-900 flex items-center gap-2">
            <BusinessIcon className="text-blue-600" /> Контрагенти ({counterparties.length})
          </Typography>
          <Typography variant="body2" className="text-slate-500 mt-1">
            Управління базою клієнтів та реквізитами для швидкої виписки документів
          </Typography>
        </div>

        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          className="shadow-md font-medium"
        >
          Додати контрагента
        </Button>
      </div>

      {/* SEARCH BAR */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4">
          <TextField
            size="small"
            placeholder="Пошук за назвою, ЄДРПОУ, ІПН чи контактною особою..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon className="text-slate-400" />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ width: { xs: "100%", sm: 420 } }}
          />
        </CardContent>
      </Card>

      {/* TABLE LIST */}
      <TableContainer component={Paper} className="border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <Table>
          <TableHead className="bg-slate-50">
            <TableRow>
              <TableCell className="font-bold text-slate-700">Контрагент</TableCell>
              <TableCell className="font-bold text-slate-700">Коди</TableCell>
              <TableCell className="font-bold text-slate-700">Адреса</TableCell>
              <TableCell className="font-bold text-slate-700">Контакти</TableCell>
              <TableCell align="right" className="font-bold text-slate-700">Дії</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" className="py-12 text-slate-400">
                  <PersonIcon style={{ fontSize: 48 }} className="mb-2 text-slate-300 opacity-50" />
                  <Typography variant="body1">Контрагентів не знайдено</Typography>
                  <Typography variant="body2" className="text-slate-400 mt-1">
                    Натисніть "Додати контрагента" або скористайтесь ІІ-чатом
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow key={item.id} hover className="transition-colors">
                  <TableCell className="text-slate-900">
                    {item.shortName && (
                      <div className="font-semibold">{item.shortName}</div>
                    )}
                    <div className={item.shortName ? "text-xs text-slate-500" : "font-semibold"}>
                      {item.name}
                    </div>
                    {item.email && <div className="text-xs text-slate-400">{item.email}</div>}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Chip label={`ЄДРПОУ ${item.edrpou}`} size="small" variant="outlined" className="font-mono text-xs text-slate-700" />
                      {item.ipn && (
                        <Chip label={`ІПН ${item.ipn}`} size="small" className="font-mono text-xs bg-blue-50 text-blue-700" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600 text-xs max-w-[200px]">
                    <div className="truncate">{item.address || "—"}</div>
                    {item.actualAddress && item.actualAddress !== item.address && (
                      <div className="text-slate-400 truncate">факт.: {item.actualAddress}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-slate-800 text-xs">
                    {item.contactPerson || "—"}
                    {item.phone && <div className="text-slate-500">{item.phone}</div>}
                  </TableCell>
                  <TableCell align="right">
                    <div className="flex justify-end gap-1">
                      <Tooltip title="Виписати Рахунок">
                        <IconButton size="small" color="primary" onClick={() => onCreateDocForCounterparty(item.id, "INVOICE")}>
                          <ReceiptIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Створити Акт">
                        <IconButton size="small" color="secondary" onClick={() => onCreateDocForCounterparty(item.id, "ACT")}>
                          <DescriptionIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Редагувати">
                        <IconButton size="small" onClick={() => handleOpenDialog(item)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Видалити">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => {
                            if (confirm(`Видалити контрагента "${item.name}"?`)) {
                              onDeleteCounterparty(item.id);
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

      {/* ADD/EDIT DIALOG */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ px: 3, py: 2, bgcolor: "primary.main", color: "white", display: "flex", alignItems: "center", gap: 1.5 }}>
            <ApartmentIcon />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              {editingItem ? "Редагування контрагента" : "Новий контрагент"}
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ pt: 2, pb: 1 }}>
          <Stack spacing={1.5} sx={{ mt: 0.5 }}>
            {/* Основні відомості */}
            <SectionLabel icon={<BusinessIcon sx={{ fontSize: 16 }} />} title="Основні відомості" />
            <TextField
              fullWidth
              size="small"
              label="Юридичне найменування *"
              placeholder="ТОВ «Готельно-курортний комплекс «Карпати»"
              value={formData.name}
              onChange={set("name")}
              required
            />
            <TextField
              fullWidth
              size="small"
              label="Скорочена назва"
              placeholder="ГК «Карпати» (для таблиць та шапки документів)"
              value={formData.shortName}
              onChange={set("shortName")}
              helperText="Необов'язково. Використовується як коротке позначення."
            />

            <Divider sx={{ my: 1 }} />

            {/* Коди */}
            <SectionLabel icon={<ApartmentIcon sx={{ fontSize: 16 }} />} title="Коди" />
            <Stack direction="row" spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Код ЄДРПОУ *"
                placeholder="05311710"
                value={formData.edrpou}
                onChange={set("edrpou")}
                slotProps={{ htmlInput: { maxLength: 10 } }}
                helperText="8 цифр для юр. особи"
              />
              <TextField
                fullWidth
                size="small"
                label="ІПН"
                placeholder="053117113127"
                value={formData.ipn}
                onChange={set("ipn")}
                slotProps={{ htmlInput: { maxLength: 12 } }}
                helperText="10 цифр"
              />
            </Stack>

            <Divider sx={{ my: 1 }} />

            {/* Адреси */}
            <SectionLabel icon={<ApartmentIcon sx={{ fontSize: 16 }} />} title="Адреса" />
            <TextField
              fullWidth
              size="small"
              label="Юридична адреса *"
              placeholder="Україна, 82200, Львівська обл., м. Трускавець, вул. Карпатська, 2"
              value={formData.address}
              onChange={set("address")}
            />
            <TextField
              fullWidth
              size="small"
              label="Фактична адреса"
              placeholder="Якщо відрізняється від юридичної"
              value={formData.actualAddress}
              onChange={set("actualAddress")}
            />

            <Divider sx={{ my: 1 }} />

            {/* Контакти */}
            <SectionLabel icon={<PersonIcon sx={{ fontSize: 16 }} />} title="Контакти" />
            <Stack direction="row" spacing={2}>
              <TextField
                fullWidth
                size="small"
                label="Контактна особа"
                placeholder="ПІБ"
                value={formData.contactPerson}
                onChange={set("contactPerson")}
              />
              <TextField
                fullWidth
                size="small"
                label="Телефон"
                placeholder="+380..."
                value={formData.phone}
                onChange={set("phone")}
              />
            </Stack>
            <TextField
              fullWidth
              size="small"
              label="Email"
              placeholder="example@domain.com"
              value={formData.email}
              onChange={set("email")}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Button onClick={() => setDialogOpen(false)} color="inherit">
            Скасувати
          </Button>
          <Button onClick={handleSave} variant="contained" color="primary" disabled={!formData.name.trim()}>
            {editingItem ? "Зберегти зміни" : "Додати контрагента"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};
