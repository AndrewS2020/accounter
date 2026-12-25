import "dotenv/config";
import express from "express";
import fs from "fs/promises";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { generateDocumentDocxBlob } from "./docxGenerator";

const DATA_FILE = process.env.DATA_FILE || path.join(process.cwd(), "data", "accounter-db.json");

function isValidAppData(value: any): boolean {
  return (
    value &&
    typeof value === "object" &&
    value.fopDetails &&
    typeof value.fopDetails === "object" &&
    Array.isArray(value.counterparties) &&
    Array.isArray(value.documents)
  );
}

async function readDbFile(): Promise<any | null> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return isValidAppData(parsed) ? parsed : null;
  } catch (err: any) {
    if (err?.code === "ENOENT") return null;
    throw err;
  }
}

async function writeDbFile(data: any): Promise<string> {
  const dir = path.dirname(DATA_FILE);
  await fs.mkdir(dir, { recursive: true });
  const tmpFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DATA_FILE);
  return new Date().toISOString();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  const PORT = Number(process.env.PORT || 3000);

  app.get("/api/data", async (_req, res) => {
    try {
      const data = await readDbFile();
      return res.json({ exists: data !== null, data });
    } catch (error) {
      console.error("Failed to read DB file:", error);
      return res.status(500).json({ error: "Не вдалося прочитати файл бази даних" });
    }
  });

  app.put("/api/data", async (req, res) => {
    const data = req.body?.data ?? req.body;
    if (!isValidAppData(data)) {
      return res.status(400).json({ error: "Некоректний формат даних" });
    }
    try {
      const updatedAt = await writeDbFile(data);
      return res.json({ ok: true, updatedAt });
    } catch (error) {
      console.error("Failed to write DB file:", error);
      return res.status(500).json({ error: "Не вдалося зберегти файл бази даних" });
    }
  });

  app.post("/api/documents/docx", async (req, res) => {
    const doc = req.body?.document;
    if (!doc?.number || !doc?.counterpartySnapshot || !doc?.fopSnapshot) {
      return res.status(400).json({ error: "Передано неповні дані документа" });
    }

    try {
      const docxBlob = await generateDocumentDocxBlob(doc);
      const docx = Buffer.from(await docxBlob.arrayBuffer());
      const prefix = doc.type === "INVOICE" ? "Rakhunok" : "Akt";
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", `attachment; filename="${prefix}_${String(doc.number).replace(/[^\w.-]/g, "_")}.docx"`);
      res.send(docx);
    } catch (error) {
      console.error("DOCX generation error:", error);
      res.status(500).json({ error: "Не вдалося створити документ DOCX" });
    }
  });

  // Initialize Gemini AI client server-side
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }

  // API endpoint for AI assistant that adds/edits counterparties, FOP details, invoices & acts
  app.post("/api/ai/assistant", async (req, res) => {
    try {
      const { message, currentData } = req.body;
      if (!apiKey || !ai) {
        return res.status(500).json({
          error: "GEMINI_API_KEY не знайдено. Перевірте настройки секретів у панелі Settings.",
        });
      }

      const todayStr = new Date().toLocaleDateString("uk-UA", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      const systemInstruction = `Ти — розумний ІІ-асистент локального додатка виписки рахунків та актів для ФОП України.
Користувач надсилає повідомлення у довільній формі, а ти аналізуєш його і формуєш JSON із відповіддю та масивом дій (actions) для оновлення локального стану додатка.

ПОТОЧНИЙ СТАН ДАНИХ ФОП У СИСТЕМІ:
1. Мої реквізити ФОП: ${JSON.stringify(currentData.fopDetails || {})}
2. Контрагенти (${currentData.counterparties?.length || 0}): ${JSON.stringify(currentData.counterparties || [])}
3. Документи (${currentData.documents?.length || 0}): ${JSON.stringify(currentData.documents || [])}

ТВОЯ ВІДПОВІДЬ ПОВИННА БУТИ СТРУКТУРОВАНИМ JSON:
{
  "reply": "Текст відповіді користувачеві українською мовою з підтвердженням виконаних дій",
  "actions": [
    // 1) Оновлення моїх реквізитів ФОП:
    {
      "type": "UPDATE_FOP",
      "payload": {
        "fullName": "ПІБ ФОП",
        "taxId": "10-значний РНОКПП (ІПН)",
        "iban": "IBAN у форматі UA...",
        "bankName": "Назва банку",
        "phone": "Телефон",
        "email": "Email"
      }
    },
    // 2) Додавання контрагента:
    {
      "type": "ADD_COUNTERPARTY",
      "payload": {
        "name": "Назва компанії/ФОП контрагента",
        "edrpou": "ЄДРПОУ або ІПН",
        "address": "Адреса",
        "contactPerson": "ПІБ контактної особи"
      }
    },
    // 3) Створення документа (Рахунок або Акт):
    {
      "type": "CREATE_DOCUMENT",
      "payload": {
        "docType": "INVOICE" | "ACT",
        "counterpartyName": "Точна або приблизна назва контрагента з наданого тексту",
        "date": "ДД.ММ.РРРР (за замовчуванням ${todayStr})",
        "items": [
          {
            "description": "Опис та назва послуги",
            "unit": "послуга / год / шт",
            "quantity": 1,
            "price": 10000,
            "amount": 10000
          }
        ]
      }
    }
  ]
}

ПРАВИЛА ТА ЛОГІКА:
1. Завжди відповідай ПРИРОДНЮ та ВВІЧЛИВО українською мовою.
2. Якщо користувач просить виписати рахунок чи акт для нового контрагента, згенеруй І action "ADD_COUNTERPARTY", І action "CREATE_DOCUMENT" за один раз!
3. Завжди розпізнавай деталі послуги (назву, кількість, ціну, суму). Якщо вказано лише загальну суму, наприклад "на 15000 грн за розробку", сформуй 1 послугу з кількістю 1 і ціною 15000.
4. Повертай ТІЛЬКИ чисто JSON у відповідь без додаткових слів чи маркдауну за межами JSON.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: [
          {
            role: "user",
            parts: [{ text: message }],
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const text = response.text || "{}";
      const parsed = JSON.parse(text);
      return res.json(parsed);
    } catch (err: any) {
      console.error("AI Assistant Server Error:", err);
      return res.status(500).json({
        error: err?.message || "Не вдалося обробити запит асистента",
      });
    }
  });

  // Vite middleware for dev or static build for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
