import React, { useState, useEffect } from "react";
import { Snackbar } from "@mui/material";
import {
  Save,
  Download,
  Upload,
  CheckCircle2,
  Database,
} from "lucide-react";
import { AppData, AppSettings, FopDetails } from "../types";
import { exportDatabaseToJson, importDatabaseFromJson } from "../utils/fileSystemApi";
import { SignaturePad } from "./SignaturePad";

interface SettingsViewProps {
  fopDetails: FopDetails;
  settings: AppSettings;
  appData: AppData;
  onUpdateFopDetails: (fop: FopDetails) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onImportAppData: (newData: AppData) => void;
  fileHandle: FileSystemFileHandle | null;
  onSetFileHandle: (handle: FileSystemFileHandle | null) => void;
}

const inputCls =
  "w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition";

const labelCls = "block text-[12px] font-medium text-slate-600 mb-1";

export const SettingsView: React.FC<SettingsViewProps> = ({
  fopDetails,
  settings,
  appData,
  onUpdateFopDetails,
  onUpdateSettings,
  onImportAppData,
}) => {
  const [fopForm, setFopForm] = useState<FopDetails>(fopDetails);
  const [settingsForm, setSettingsForm] = useState<AppSettings>(settings);
  const [snackbarMsg, setSnackbarMsg] = useState<string | null>(null);

  useEffect(() => {
    setFopForm(fopDetails);
  }, [fopDetails]);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const handleSaveAll = () => {
    onUpdateFopDetails(fopForm);
    onUpdateSettings(settingsForm);
    setSnackbarMsg("Налаштування та реквізити збережено!");
  };

  const handleSaveFop = () => {
    onUpdateFopDetails(fopForm);
    setSnackbarMsg("Реквізити ФОП успішно збережено!");
  };

  const handleSaveSettings = () => {
    onUpdateSettings(settingsForm);
    setSnackbarMsg("Шаблони документів збережено!");
  };

  const handleExportBackup = async () => {
    try {
      await exportDatabaseToJson(appData);
      setSnackbarMsg("Файл резервної копії бази завантажено!");
    } catch (err: any) {
      setSnackbarMsg("Помилка експорту: " + (err?.message || "Невідома помилка"));
    }
  };

  const handleImportBackup = async () => {
    const result = await importDatabaseFromJson();
    if (result.success && result.data) {
      onImportAppData(result.data);
      setFopForm(result.data.fopDetails);
      if (result.data.settings) setSettingsForm(result.data.settings);
      setSnackbarMsg(
        `Базу відновлено: ${result.stats?.docs || 0} документів, ${result.stats?.counterparties || 0} контрагентів.`
      );
    } else if (result.error && result.error !== "Скасовано користувачем") {
      setSnackbarMsg(result.error);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      {/* COMPACT TOP TOOLBAR */}
      <header className="shrink-0 px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
        <div className="min-w-0">
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900">
            Налаштування
          </h1>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium px-3.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Зберегти все</span>
        </button>
      </header>

      {/* FLAT FULL-HEIGHT SCROLLABLE CONTENT */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-200">
        {/* SECTION 1: FOP REQUISITES */}
        <section className="px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <h2 className="text-[14px] font-semibold text-slate-900">Реквізити ФОП</h2>
            <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
              Підставляються автоматично у шапку та блок постачальника для нових рахунків і актів.
            </p>
          </div>

          <div className="lg:col-span-8 max-w-2xl space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>ПІБ ФОП *</label>
                <input
                  type="text"
                  className={inputCls}
                  value={fopForm.fullName}
                  onChange={(e) => setFopForm({ ...fopForm, fullName: e.target.value })}
                  placeholder="ФОП Іванов Іван Іванович"
                />
              </div>

              <div>
                <label className={labelCls}>РНОКПП (ІПН) *</label>
                <input
                  type="text"
                  className={`${inputCls} tabular-nums`}
                  value={fopForm.taxId}
                  onChange={(e) => setFopForm({ ...fopForm, taxId: e.target.value })}
                  placeholder="10 цифр"
                />
              </div>

              <div>
                <label className={labelCls}>IBAN *</label>
                <input
                  type="text"
                  className={`${inputCls} tabular-nums`}
                  value={fopForm.iban}
                  onChange={(e) => setFopForm({ ...fopForm, iban: e.target.value })}
                  placeholder="UA..."
                />
              </div>

              <div>
                <label className={labelCls}>Назва банку *</label>
                <input
                  type="text"
                  className={inputCls}
                  value={fopForm.bankName}
                  onChange={(e) => setFopForm({ ...fopForm, bankName: e.target.value })}
                  placeholder="АТ «УНІВЕРСАЛБАНК», МФО 322001"
                />
              </div>

              <div>
                <label className={labelCls}>Телефон *</label>
                <input
                  type="text"
                  className={`${inputCls} tabular-nums`}
                  value={fopForm.phone}
                  onChange={(e) => setFopForm({ ...fopForm, phone: e.target.value })}
                  placeholder="+380..."
                />
              </div>

              <div>
                <label className={labelCls}>Email *</label>
                <input
                  type="email"
                  className={inputCls}
                  value={fopForm.email}
                  onChange={(e) => setFopForm({ ...fopForm, email: e.target.value })}
                  placeholder="fop@example.com"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelCls}>Адреса реєстрації ФОП</label>
                <input
                  type="text"
                  className={inputCls}
                  value={fopForm.address || ""}
                  onChange={(e) => setFopForm({ ...fopForm, address: e.target.value })}
                  placeholder="Україна, м. Київ, вул..."
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveFop}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium px-3 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Зберегти реквізити</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 2: SIGNATURE */}
        <section className="px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <h2 className="text-[14px] font-semibold text-slate-900">Підпис ФОП</h2>
            <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
              Намалюйте підпис мишкою або пальцем — він автоматично вставляється у рахунки та акти (і в DOCX).
            </p>
          </div>

          <div className="lg:col-span-8 max-w-2xl">
            <SignaturePad
              value={fopForm.signatureDataUrl}
              onChange={(dataUrl) => setFopForm((prev) => ({ ...prev, signatureDataUrl: dataUrl }))}
            />
          </div>
        </section>

        {/* SECTION 3: TEMPLATES */}
        <section className="px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <h2 className="text-[14px] font-semibold text-slate-900">Шаблони документів</h2>
            <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
              Типові формулювання для примітки до рахунку та тексту акта наданих послуг.
            </p>
          </div>

          <div className="lg:col-span-8 max-w-2xl space-y-4">
            <div>
              <label className={labelCls}>Примітка за замовчуванням для рахунків</label>
              <textarea
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition resize-y"
                value={settingsForm.defaultInvoiceNotes}
                onChange={(e) => setSettingsForm({ ...settingsForm, defaultInvoiceNotes: e.target.value })}
              />
            </div>

            <div>
              <label className={labelCls}>Стандартний текст акта наданих послуг</label>
              <textarea
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition resize-y"
                value={settingsForm.defaultActText}
                onChange={(e) => setSettingsForm({ ...settingsForm, defaultActText: e.target.value })}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12.5px] font-medium px-3 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Зберегти шаблони</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 4: DATABASE BACKUP */}
        <section className="px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <h2 className="text-[14px] font-semibold text-slate-900">База даних і резервні копії</h2>
            <p className="text-[12.5px] text-slate-500 mt-1 leading-relaxed">
              Дані автоматично зберігаються у локальному JSON-файлі на сервері та дублюються у браузері.
            </p>
          </div>

          <div className="lg:col-span-8 max-w-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/60">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-900">
                    <span>data/accounter-db.json</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <div className="text-[12px] text-slate-500 mt-0.5 tabular-nums">
                    {appData.documents.length} документів · {appData.counterparties.length} контрагентів
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[12.5px] font-medium px-3 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Експорт JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleImportBackup}
                  className="h-8 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[12.5px] font-medium px-3 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Імпорт JSON</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* BOTTOM SUMMARY BAR */}
      <footer className="shrink-0 px-6 py-2.5 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-[12px] text-slate-500">
        <span>Локальна синхронізація увімкнена</span>
        <span className="tabular-nums text-slate-400">
          {appData.documents.length} док. · {appData.counterparties.length} контр.
        </span>
      </footer>

      <Snackbar
        open={Boolean(snackbarMsg)}
        autoHideDuration={4000}
        onClose={() => setSnackbarMsg(null)}
        message={snackbarMsg}
      />
    </div>
  );
};
