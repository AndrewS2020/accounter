import React, { useState } from "react";
import {
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import ApartmentIcon from "@mui/icons-material/Apartment";
import {
  Plus,
  Search,
  X,
  FileText,
  FileCheck2,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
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
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.shortName || "").toLowerCase().includes(q) ||
      c.edrpou.toLowerCase().includes(q) ||
      (c.ipn || "").toLowerCase().includes(q) ||
      c.contactPerson.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      {/* COMPACT TOP TOOLBAR */}
      <header className="shrink-0 px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900 whitespace-nowrap">
            Контрагенти
          </h1>
          <span className="text-[12px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
            {counterparties.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за назвою, ЄДРПОУ, ІПН..."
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

          <button
            type="button"
            onClick={() => handleOpenDialog()}
            className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium px-3 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Додати</span>
          </button>
        </div>
      </header>

      {/* FULL-HEIGHT TABLE */}
      <div className="flex-1 min-h-0 overflow-auto bg-white">
        {filtered.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 py-16">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <Users className="w-6 h-6" strokeWidth={1.6} />
            </div>
            <div className="text-sm font-medium text-slate-800">Контрагентів не знайдено</div>
            <div className="text-xs text-slate-500 mt-1 max-w-xs">
              Натисніть «Додати», щоб створити першого контрагента
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs">
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-500">
                <th className="py-2.5 pl-6 pr-3">Контрагент</th>
                <th className="py-2.5 px-3 whitespace-nowrap w-[190px]">Коди</th>
                <th className="py-2.5 px-3 w-[260px]">Адреса</th>
                <th className="py-2.5 px-3 whitespace-nowrap w-[200px]">Контакти</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap w-[156px]">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const title = item.shortName?.trim() || item.name;
                return (
                  <tr
                    key={item.id}
                    onClick={() => handleOpenDialog(item)}
                    className="group hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pl-6 pr-3 min-w-[200px] max-w-0">
                      <div className="text-[13px] font-medium text-slate-900 truncate">
                        {title}
                      </div>
                      {item.shortName && (
                        <div className="text-[11.5px] text-slate-400 truncate">
                          {item.name}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                      <div className="text-[12.5px] text-slate-800">
                        <span className="text-slate-400 mr-1">ЄДРПОУ</span>
                        <span className="font-medium">{item.edrpou || "—"}</span>
                      </div>
                      {item.ipn && (
                        <div className="text-[11.5px] text-slate-500">
                          <span className="text-slate-400 mr-1">ІПН</span>
                          {item.ipn}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 max-w-[260px]">
                      <div className="text-[12.5px] text-slate-600 truncate">
                        {item.address || "—"}
                      </div>
                      {item.actualAddress && item.actualAddress !== item.address && (
                        <div className="text-[11px] text-slate-400 truncate">
                          факт.: {item.actualAddress}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="text-[12.5px] text-slate-800 truncate">
                        {item.contactPerson || "—"}
                      </div>
                      {(item.phone || item.email) && (
                        <div className="text-[11.5px] text-slate-400 truncate tabular-nums">
                          {item.phone || item.email}
                        </div>
                      )}
                    </td>

                    <td
                      className="py-3 pl-3 pr-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={() => onCreateDocForCounterparty(item.id, "INVOICE")}
                          title="Виписати рахунок"
                          className="p-1.5 rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <FileText className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateDocForCounterparty(item.id, "ACT")}
                          title="Створити акт"
                          className="p-1.5 rounded-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          <FileCheck2 className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDialog(item)}
                          title="Редагувати"
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-[15px] h-[15px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Видалити контрагента "${title}"?`)) {
                              onDeleteCounterparty(item.id);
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

      {/* BOTTOM SUMMARY BAR */}
      <footer className="shrink-0 px-6 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-[12px] text-slate-500">
        <div className="tabular-nums">
          Показано <span className="font-semibold text-slate-700">{filtered.length}</span> з{" "}
          <span className="font-semibold text-slate-700">{counterparties.length}</span>
        </div>
        <div className="text-slate-400">
          Клік по рядку — редагувати
        </div>
      </footer>

      {/* ADD/EDIT DIALOG */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ px: 3, py: 2, bgcolor: "#0f172a", color: "white", display: "flex", alignItems: "center", gap: 1.5 }}>
            <ApartmentIcon />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {editingItem ? "Редагування контрагента" : "Новий контрагент"}
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ pt: 2, pb: 1 }}>
          <Stack spacing={1.5} sx={{ mt: 0.5 }}>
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
