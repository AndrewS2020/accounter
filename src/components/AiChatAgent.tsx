import React, { useState, useRef, useEffect } from "react";
import {
  Drawer,
  IconButton,
  Typography,
  TextField,
  Button,
  Chip,
  Paper,
  CircularProgress,
  Badge,
  Tooltip,
} from "@mui/material";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import ReceiptIcon from "@mui/icons-material/Receipt";
import DescriptionIcon from "@mui/icons-material/Description";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { AppData, ChatMessage, Counterparty, Document, DocumentType, FopDetails } from "../types";
import { generateNextDocumentNumber, getCurrentYear } from "../utils/documentUtils";

interface AiChatAgentProps {
  open: boolean;
  onClose: () => void;
  appData: AppData;
  onUpdateAppData: (updater: (prev: AppData) => AppData) => void;
  onViewDoc: (doc: Document) => void;
}

export const AiChatAgent: React.FC<AiChatAgentProps> = ({
  open,
  onClose,
  appData,
  onUpdateAppData,
  onViewDoc,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      sender: "assistant",
      text: "Вітаю! Я Ваш ШІ-помічник з виписки рахунків та актів. Надішліть будь-який текст (наприклад: 'Створи рахунок для ТОВ «Нова Пошта» на послуги дизайну 18000 грн' або 'Зміни мій IBAN'), і я автоматично заповню всі реквізити та створити документ!",
      timestamp: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          currentData: appData,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Помилка відповіді від сервера ІІ");
      }

      const responseData = await res.json();
      const { reply, actions } = responseData;

      const actionsPerformedStr: string[] = [];
      let lastCreatedDoc: Document | null = null;

      if (Array.isArray(actions) && actions.length > 0) {
        onUpdateAppData((prevData) => {
          let updatedFop = { ...prevData.fopDetails };
          let updatedCounterparties = [...prevData.counterparties];
          let updatedDocuments = [...prevData.documents];

          actions.forEach((act: any) => {
            // 1. UPDATE FOP DETAILS
            if (act.type === "UPDATE_FOP" && act.payload) {
              const p = act.payload;
              if (p.fullName) updatedFop.fullName = p.fullName;
              if (p.taxId) updatedFop.taxId = p.taxId;
              if (p.iban) updatedFop.iban = p.iban;
              if (p.bankName) updatedFop.bankName = p.bankName;
              if (p.phone) updatedFop.phone = p.phone;
              if (p.email) updatedFop.email = p.email;
              actionsPerformedStr.push("Оновлено реквізити ФОП");
            }

            // 2. ADD COUNTERPARTY
            if (act.type === "ADD_COUNTERPARTY" && act.payload) {
              const p = act.payload;
              if (p.name) {
                const existingIndex = updatedCounterparties.findIndex(
                  (c) => c.name.toLowerCase() === p.name.toLowerCase()
                );
                if (existingIndex >= 0) {
                  updatedCounterparties[existingIndex] = {
                    ...updatedCounterparties[existingIndex],
                    edrpou: p.edrpou || updatedCounterparties[existingIndex].edrpou,
                    address: p.address || updatedCounterparties[existingIndex].address,
                    contactPerson: p.contactPerson || updatedCounterparties[existingIndex].contactPerson,
                  };
                  actionsPerformedStr.push(`Оновлено контрагента "${p.name}"`);
                } else {
                  const newCp: Counterparty = {
                    id: `cnt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                    name: p.name,
                    edrpou: p.edrpou || "00000000",
                    address: p.address || "",
                    contactPerson: p.contactPerson || "",
                    createdAt: new Date().toISOString(),
                  };
                  updatedCounterparties.push(newCp);
                  actionsPerformedStr.push(`Додано нового контрагента "${p.name}"`);
                }
              }
            }

            // 3. CREATE DOCUMENT
            if (act.type === "CREATE_DOCUMENT" && act.payload) {
              const p = act.payload;
              const docType: DocumentType = p.docType === "ACT" ? "ACT" : "INVOICE";

              // Find or select counterparty
              let cp = updatedCounterparties.find(
                (c) => c.name.toLowerCase().includes((p.counterpartyName || "").toLowerCase())
              );

              if (!cp && p.counterpartyName) {
                // Auto create counterparty on the fly!
                cp = {
                  id: `cnt-${Date.now()}`,
                  name: p.counterpartyName,
                  edrpou: p.edrpou || "00000000",
                  address: "",
                  contactPerson: "",
                  createdAt: new Date().toISOString(),
                };
                updatedCounterparties.push(cp);
              }

              if (!cp) {
                cp = updatedCounterparties[0] || {
                  id: "cnt-fallback",
                  name: p.counterpartyName || "Клієнт",
                  edrpou: "00000000",
                  address: "",
                  contactPerson: "",
                  createdAt: new Date().toISOString(),
                };
              }

              const year = getCurrentYear();
              const autoNum = generateNextDocumentNumber(updatedDocuments, docType, year);

              const items = Array.isArray(p.items) && p.items.length > 0
                ? p.items.map((it: any, idx: number) => ({
                    id: `it-${Date.now()}-${idx}`,
                    description: it.description || "Надання послуг",
                    unit: it.unit || "послуга",
                    quantity: Number(it.quantity) || 1,
                    price: Number(it.price) || Number(it.amount) || 1000,
                    amount: Number(it.amount) || (Number(it.quantity) || 1) * (Number(it.price) || 1000),
                  }))
                : [
                    {
                      id: `it-${Date.now()}`,
                      description: "Надання інформаційно-консультаційних послуг",
                      unit: "послуга",
                      quantity: 1,
                      price: 10000,
                      amount: 10000,
                    },
                  ];

              const totalAmount = items.reduce((s: number, i: any) => s + i.amount, 0);

              const newDoc: Document = {
                id: `doc-${Date.now()}`,
                type: docType,
                number: p.number || autoNum,
                year: year,
                date: p.date || new Date().toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" }),
                counterpartyId: cp.id,
                counterpartySnapshot: cp,
                fopSnapshot: updatedFop,
                items,
                totalAmount,
                notes: docType === "INVOICE" ? prevData.settings.defaultInvoiceNotes : undefined,
                actText: docType === "ACT" ? prevData.settings.defaultActText : undefined,
                createdAt: new Date().toISOString(),
              };

              updatedDocuments.unshift(newDoc);
              lastCreatedDoc = newDoc;
              actionsPerformedStr.push(`Створено ${docType === "INVOICE" ? "Рахунок" : "Акт"} № ${newDoc.number}`);
            }
          });

          return {
            ...prevData,
            fopDetails: updatedFop,
            counterparties: updatedCounterparties,
            documents: updatedDocuments,
          };
        });
      }

      const assistantMsg: ChatMessage = {
        id: `ast-${Date.now()}`,
        sender: "assistant",
        text: reply || "Дію успішно виконано!",
        timestamp: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
        actionsPerformed: actionsPerformedStr,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error("AI Agent Client Error:", err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: "assistant",
        text: `Помилка обробки: ${err.message || "Не вдалося вийти на зв'язок із ШІ"}. Будь ласка, перевірте підключення чи спробуйте інший формулювання.`,
        timestamp: new Date().toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    "Створи рахунок для ТОВ 'Розетка' на розробку сайту 25000 грн",
    "Додай контрагента ТОВ 'Нова Пошта', ЄДРПОУ 38492019, адреса м. Київ",
    "Створи акт наданих послуг для ТОВ 'Медіа' на суму 12000 грн від сьогодні",
    "Онови мої реквізити: IBAN UA82305299000002600123456789",
  ];

  return (
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 } } } }}>
      <div className="flex flex-col h-full bg-slate-50">
        {/* HEADER */}
        <div className="bg-slate-900 text-white p-4 flex justify-between items-center shadow-md">
          <div className="flex items-center gap-2">
            <AutoAwesomeIcon className="text-blue-400" />
            <div>
              <Typography variant="subtitle1" className="font-bold leading-tight">
                ШІ Чат Асистент
              </Typography>
              <Typography variant="caption" className="text-slate-400">
                Автоматична виписка документів з тексту
              </Typography>
            </div>
          </div>
          <IconButton onClick={onClose} size="small" sx={{ color: "white" }}>
            <CloseIcon />
          </IconButton>
        </div>

        {/* CHAT MESSAGES LIST */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m) => {
            const isUser = m.sender === "user";
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] p-3.5 rounded-2xl shadow-sm text-sm ${
                    isUser
                      ? "bg-blue-600 text-white rounded-br-none"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-none"
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>

                  {/* ACTION BADGES */}
                  {m.actionsPerformed && m.actionsPerformed.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                      {m.actionsPerformed.map((act, i) => (
                        <Chip
                          key={i}
                          label={act}
                          size="small"
                          color="success"
                          variant="outlined"
                          className="text-[11px] font-semibold bg-emerald-50"
                        />
                      ))}
                    </div>
                  )}

                  <span className={`text-[10px] block mt-1.5 ${isUser ? "text-blue-200 text-right" : "text-slate-400"}`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2 text-slate-500 text-xs bg-white p-3 rounded-xl border border-slate-200 max-w-xs shadow-sm">
              <CircularProgress size={16} /> ШІ аналізує текст та формує реквізити...
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* SAMPLE PROMPTS */}
        <div className="p-3 bg-white border-t border-slate-200 space-y-1">
          <Typography variant="caption" className="text-slate-400 font-semibold uppercase block tracking-wider">
            Швидкі команди:
          </Typography>
          <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
            {samplePrompts.map((p, idx) => (
              <Chip
                key={idx}
                label={p}
                size="small"
                onClick={() => handleSend(p)}
                className="text-xs bg-slate-100 hover:bg-blue-50 cursor-pointer text-slate-700"
              />
            ))}
          </div>
        </div>

        {/* INPUT BOX */}
        <div className="p-3 bg-white border-t border-slate-200 flex gap-2">
          <TextField
            fullWidth
            size="small"
            multiline
            maxRows={3}
            placeholder="Напишіть довільний текст..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <IconButton
            color="primary"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            sx={{ bgcolor: "#2563eb", color: "white", "&:hover": { bgcolor: "#1d4ed8" } }}
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </div>
      </div>
    </Drawer>
  );
};
