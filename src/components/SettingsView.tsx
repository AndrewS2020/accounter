import React, { useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Alert,
  Paper,
  Box,
  Snackbar,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import SettingsIcon from "@mui/icons-material/Settings";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import DevicesIcon from "@mui/icons-material/Devices";
import { AppData, AppSettings, FopDetails } from "../types";
import { exportDatabaseToJson, importDatabaseFromJson } from "../utils/fileSystemApi";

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
      setSnackbarMsg("Файл резервної копії бази успішно завантажено!");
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
        `Базу даних успішно відновлено! Завантажено ${result.stats?.docs || 0} документів та ${result.stats?.counterparties || 0} контрагентів.`
      );
    } else if (result.error && result.error !== "Скасовано користувачем") {
      setSnackbarMsg(result.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <Typography variant="h5" component="h1" className="font-bold text-slate-900 flex items-center gap-2">
          <SettingsIcon className="text-blue-600" /> Налаштування
        </Typography>
        <Typography variant="body2" className="text-slate-500 mt-1">
          Управління моїми реквізитами ФОП, шаблонами та перенесенням бази на інший пристрій
        </Typography>
      </div>

      {/* MY FOP REQUISITES */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 space-y-4">
          <Typography variant="h6" className="font-bold text-slate-900 border-b border-slate-200 pb-2">
            Реквізити мого ФОП
          </Typography>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <TextField
                fullWidth
                label="ПІБ ФОП *"
                value={fopForm.fullName}
                onChange={(e) => setFopForm({ ...fopForm, fullName: e.target.value })}
                placeholder="ФОП Іванов Іван Іванович"
              />
            </div>

            <div>
              <TextField
                fullWidth
                label="РНОКПП (ІПН) *"
                value={fopForm.taxId}
                onChange={(e) => setFopForm({ ...fopForm, taxId: e.target.value })}
                placeholder="10 цифр"
              />
            </div>

            <div>
              <TextField
                fullWidth
                label="IBAN (Банківський рахунок) *"
                value={fopForm.iban}
                onChange={(e) => setFopForm({ ...fopForm, iban: e.target.value })}
                placeholder="UA..."
              />
            </div>

            <div>
              <TextField
                fullWidth
                label="Назва банку *"
                value={fopForm.bankName}
                onChange={(e) => setFopForm({ ...fopForm, bankName: e.target.value })}
                placeholder="АТ КБ 'ПРИВАТБАНК'"
              />
            </div>

            <div>
              <TextField
                fullWidth
                label="Телефон *"
                value={fopForm.phone}
                onChange={(e) => setFopForm({ ...fopForm, phone: e.target.value })}
                placeholder="+380..."
              />
            </div>

            <div>
              <TextField
                fullWidth
                label="Email *"
                value={fopForm.email}
                onChange={(e) => setFopForm({ ...fopForm, email: e.target.value })}
                placeholder="fop@example.com"
              />
            </div>

            <div className="sm:col-span-2">
              <TextField
                fullWidth
                label="Адреса реєстрації ФОП"
                value={fopForm.address || ""}
                onChange={(e) => setFopForm({ ...fopForm, address: e.target.value })}
                placeholder="Україна, м. Київ, вул..."
              />
            </div>
          </div>

          <Box className="flex justify-end pt-2">
            <Button
              variant="contained"
              color="primary"
              startIcon={<SaveIcon />}
              onClick={handleSaveFop}
              className="font-semibold"
            >
              Зберегти реквізити
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* TEMPLATE EDITING */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 space-y-4">
          <Typography variant="h6" className="font-bold text-slate-900 border-b border-slate-200 pb-2">
            Шаблони документів
          </Typography>

          <TextField
            fullWidth
            multiline
            rows={2}
            label="Примітка за замовчуванням для рахунків"
            value={settingsForm.defaultInvoiceNotes}
            onChange={(e) => setSettingsForm({ ...settingsForm, defaultInvoiceNotes: e.target.value })}
          />

          <TextField
            fullWidth
            multiline
            rows={2}
            label="Стандартне формулювання для актів наданих послуг"
            value={settingsForm.defaultActText}
            onChange={(e) => setSettingsForm({ ...settingsForm, defaultActText: e.target.value })}
          />

          <Box className="flex justify-end pt-2">
            <Button
              variant="contained"
              color="primary"
              startIcon={<SaveIcon />}
              onClick={handleSaveSettings}
              className="font-semibold"
            >
              Зберегти шаблони
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* BACKUP & CROSS-DEVICE MIGRATION */}
      <Card className="border border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <DevicesIcon className="text-blue-600" />
            <Typography variant="h6" className="font-bold text-slate-900">
              Перенесення та резервне копіювання бази (JSON)
            </Typography>
          </div>

          <Alert severity="info" className="text-xs leading-relaxed">
            <div>
              <strong>Як перенести всі дані на інший комп'ютер чи браузер:</strong>
            </div>
            <ol className="list-decimal pl-4 mt-1 space-y-0.5">
              <li>Натисніть <strong>«Експортувати базу (JSON)»</strong> на цьому пристрої (завантажиться файл копії).</li>
              <li>Перешліть або скопіюйте отриманий <code>.json</code> файл на новий комп'ютер/телефон.</li>
              <li>Відкрийте додаток на новому пристрої та натисніть <strong>«Імпортувати базу (JSON)»</strong>.</li>
            </ol>
          </Alert>

          <Paper className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <CheckCircleIcon color="success" fontSize="small" />
                Хранилище: IndexedDB + Локальна синхронізація
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Поточний стан бази: <strong>{appData.documents.length}</strong> документів, <strong>{appData.counterparties.length}</strong> контрагентів
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <Button
                variant="outlined"
                color="primary"
                startIcon={<CloudDownloadIcon />}
                onClick={handleExportBackup}
                fullWidth
                className="font-semibold"
              >
                Експортувати базу (JSON)
              </Button>

              <Button
                variant="contained"
                color="primary"
                startIcon={<CloudUploadIcon />}
                onClick={handleImportBackup}
                fullWidth
                className="font-semibold"
              >
                Імпортувати базу (JSON)
              </Button>
            </div>
          </Paper>
        </CardContent>
      </Card>

      <Snackbar
        open={Boolean(snackbarMsg)}
        autoHideDuration={4000}
        onClose={() => setSnackbarMsg(null)}
        message={snackbarMsg}
      />
    </div>
  );
};

