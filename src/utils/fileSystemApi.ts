import { AppData } from "../types";
import { persistAppData } from "./idbStorage";

/**
 * Universal JSON Export: Downloads backup file in any browser (Chrome, Safari, Firefox, iOS, Android).
 */
export async function exportDatabaseToJson(data: AppData): Promise<void> {
  const dateStr = new Date().toISOString().slice(0, 10);
  const timeStr = new Date().toTimeString().slice(0, 5).replace(":", "-");
  const fileName = `accounter_backup_${dateStr}_${timeStr}.json`;
  const jsonContent = JSON.stringify(data, null, 2);

  // If File System Access API is available and user is on a desktop Chromium browser
  if ("showSaveFilePicker" in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: "Accounter JSON Database Backup",
            accept: { "application/json": [".json"] },
          },
        ],
      });

      if (handle) {
        const writable = await handle.createWritable();
        await writable.write(jsonContent);
        await writable.close();
        return;
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        // User cancelled dialog
        return;
      }
      console.warn("File System Save Picker error, falling back to direct download:", err);
    }
  }

  // Universal Fallback: standard browser download
  const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Universal JSON Import: Reads backup file in any browser using file picker or fallback input.
 */
export async function importDatabaseFromJson(): Promise<{
  success: boolean;
  data?: AppData;
  error?: string;
  stats?: { docs: number; counterparties: number; fopName: string };
}> {
  return new Promise(async (resolve) => {
    // 1. Try modern File System Access API if available
    if ("showOpenFilePicker" in window) {
      try {
        const [handle] = await (window as any).showOpenFilePicker({
          types: [
            {
              description: "Accounter JSON Database Backup",
              accept: { "application/json": [".json"] },
            },
          ],
          multiple: false,
        });

        if (handle) {
          const file = await handle.getFile();
          const text = await file.text();
          const result = validateAndParseAppData(text);
          if (result.success && result.data) {
            await persistAppData(result.data);
          }
          return resolve(result);
        }
      } catch (err: any) {
        if (err.name === "AbortError") {
          return resolve({ success: false, error: "Скасовано користувачем" });
        }
        console.warn("File System Open Picker error, falling back to file input:", err);
      }
    }

    // 2. Universal fallback: HTML input[type=file]
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.display = "none";

    input.onchange = async (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) {
        return resolve({ success: false, error: "Файл не обрано" });
      }

      try {
        const text = await file.text();
        const result = validateAndParseAppData(text);
        if (result.success && result.data) {
          await persistAppData(result.data);
        }
        resolve(result);
      } catch (err: any) {
        resolve({
          success: false,
          error: "Помилка читання файлу: " + (err?.message || "Невідома помилка"),
        });
      } finally {
        document.body.removeChild(input);
      }
    };

    input.oncancel = () => {
      resolve({ success: false, error: "Скасовано користувачем" });
      if (document.body.contains(input)) {
        document.body.removeChild(input);
      }
    };

    document.body.appendChild(input);
    input.click();
  });
}

function validateAndParseAppData(jsonText: string): {
  success: boolean;
  data?: AppData;
  error?: string;
  stats?: { docs: number; counterparties: number; fopName: string };
} {
  try {
    const parsed = JSON.parse(jsonText);

    if (
      !parsed ||
      typeof parsed !== "object" ||
      !Array.isArray(parsed.counterparties) ||
      !Array.isArray(parsed.documents) ||
      !parsed.fopDetails
    ) {
      return {
        success: false,
        error: "Некоректний формат файлу. Очікується файл резервної копії Accounter (JSON).",
      };
    }

    const data: AppData = {
      fopDetails: {
        fullName: String(parsed.fopDetails.fullName || ""),
        taxId: String(parsed.fopDetails.taxId || ""),
        iban: String(parsed.fopDetails.iban || ""),
        bankName: String(parsed.fopDetails.bankName || ""),
        phone: String(parsed.fopDetails.phone || ""),
        email: String(parsed.fopDetails.email || ""),
        address: parsed.fopDetails.address ? String(parsed.fopDetails.address) : undefined,
      },
      counterparties: parsed.counterparties,
      documents: parsed.documents,
      settings: parsed.settings || {
        defaultActText: "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має.",
      },
    };

    return {
      success: true,
      data,
      stats: {
        docs: data.documents.length,
        counterparties: data.counterparties.length,
        fopName: data.fopDetails.fullName || "ФОП",
      },
    };
  } catch (err: any) {
    return {
      success: false,
      error: "Помилка аналізу JSON: файл пошкоджений або має невірний синтаксис.",
    };
  }
}
