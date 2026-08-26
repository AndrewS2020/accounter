import React from "react";
import { Document } from "../types";
import { formatCurrencyUk, numberToWordsUk } from "../utils/numberToWordsUk";

interface DocumentPrintLayoutProps {
  document: Document;
}

// Convert "DD.MM.YYYY" to Ukrainian long date e.g. "11 серпня 2026 р."
function formatUkDateLong(dateStr: string): string {
  const months = [
    "січня", "лютого", "березня", "квітня", "травня", "червня",
    "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"
  ];
  const parts = dateStr.split(".");
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const monthIdx = parseInt(parts[1], 10) - 1;
    const year = parts[2];
    if (monthIdx >= 0 && monthIdx < 12) {
      return `«${day}» ${months[monthIdx]} ${year} р.`;
    }
  }
  return dateStr;
}

export const DocumentPrintLayout: React.FC<DocumentPrintLayoutProps> = ({ document: doc }) => {
  const isInvoice = doc.type === "INVOICE";
  const fop = doc.fopSnapshot;
  const buyer = doc.counterpartySnapshot;
  const formattedDate = formatUkDateLong(doc.date);
  const totalInWords = numberToWordsUk(doc.totalAmount);

  return (
    <div
      id="printable-document"
      className="bg-white text-slate-900 p-8 md:p-12 max-w-[800px] mx-auto text-sm leading-relaxed shadow-sm font-sans select-text border border-slate-200"
      style={{ fontFamily: "'Inter', 'Roboto', 'Arial', sans-serif" }}
    >
      {/* BANK DETAILS TABLE FOR INVOICE */}
      {isInvoice && (
        <div className="mb-6 border border-slate-800 rounded-sm overflow-hidden text-xs">
          <table className="w-full border-collapse">
            <tbody>
              <tr className="border-b border-slate-800">
                <td className="p-2 border-r border-slate-800 w-1/2 align-top">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Отримувач:</div>
                  <div className="font-bold text-slate-900">{fop.fullName}</div>
                  <div>РНОКПП (ІПН): <span className="font-mono">{fop.taxId}</span></div>
                </td>
                <td className="p-2 align-top">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Банк отримувача:</div>
                  <div className="font-semibold text-slate-900">{fop.bankName}</div>
                </td>
              </tr>
              <tr>
                <td className="p-2 border-r border-slate-800 align-top">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Рахунок (IBAN):</div>
                  <div className="font-mono font-bold text-slate-900 text-sm tracking-wide">{fop.iban}</div>
                </td>
                <td className="p-2 align-top">
                  <div className="text-[10px] text-slate-500 uppercase font-semibold">Контакти отримувача:</div>
                  <div>{fop.phone} | {fop.email}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* DOCUMENT TITLE */}
      <div className="text-center my-6 border-b-2 border-slate-900 pb-3">
        <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wide text-slate-900">
          {isInvoice ? `РАХУНОК НА ОПЛАТУ № ${doc.number}` : `АКТ НАДАНИХ ПОСЛУГ № ${doc.number}`}
        </h1>
        <p className="text-sm text-slate-700 font-medium mt-1">від {formattedDate}</p>
      </div>

      {/* REQUISITES BLOCK */}
      <div className="grid grid-cols-1 gap-3 mb-6 text-xs leading-normal">
        <div className="flex border-b border-slate-200 pb-2">
          <div className="w-32 font-bold text-slate-700 shrink-0">
            {isInvoice ? "Постачальник:" : "Виконавець:"}
          </div>
          <div className="text-slate-900">
            <span className="font-bold">{fop.fullName}</span>, ІПН: {fop.taxId}, IBAN: {fop.iban}, в {fop.bankName}.
            {fop.address && <div>Адреса: {fop.address}</div>}
            <div>Тел: {fop.phone}, Email: {fop.email}</div>
          </div>
        </div>

        <div className="flex border-b border-slate-200 pb-2">
          <div className="w-32 font-bold text-slate-700 shrink-0">
            {isInvoice ? "Покупець:" : "Замовник:"}
          </div>
          <div className="text-slate-900">
            <span className="font-bold">{buyer.shortName || buyer.name}</span>, ЄДРПОУ: {buyer.edrpou}
            {buyer.ipn && <span>, ІПН: {buyer.ipn}</span>}
            {buyer.address && <div>Адреса: {buyer.address}</div>}
            {buyer.contactPerson && <div>Контактна особа: {buyer.contactPerson}</div>}
          </div>
        </div>

        {isInvoice && doc.notes && (
          <div className="flex border-b border-slate-200 pb-2">
            <div className="w-32 font-bold text-slate-700 shrink-0">Примітка:</div>
            <div className="text-slate-800 italic">{doc.notes}</div>
          </div>
        )}
      </div>

      {/* ITEMS TABLE */}
      <div className="mb-6 overflow-x-auto">
        <table className="w-full border-collapse border border-slate-800 text-xs">
          <thead>
            <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-800">
              <th className="border border-slate-800 p-2 w-10 text-center">№</th>
              <th className="border border-slate-800 p-2 text-left">Найменування робіт / послуг</th>
              <th className="border border-slate-800 p-2 w-16 text-center">К-сть</th>
              <th className="border border-slate-800 p-2 w-16 text-center">Од.</th>
              <th className="border border-slate-800 p-2 w-24 text-right">Ціна, грн</th>
              <th className="border border-slate-800 p-2 w-28 text-right">Сума, грн</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.map((item, idx) => (
              <tr key={item.id || idx} className="border-b border-slate-800">
                <td className="border border-slate-800 p-2 text-center text-slate-700">{idx + 1}</td>
                <td className="border border-slate-800 p-2 font-medium text-slate-900">{item.description}</td>
                <td className="border border-slate-800 p-2 text-center text-slate-800">{item.quantity}</td>
                <td className="border border-slate-800 p-2 text-center text-slate-800">{item.unit || "послуга"}</td>
                <td className="border border-slate-800 p-2 text-right font-mono text-slate-900">{formatCurrencyUk(item.price).replace(" грн", "")}</td>
                <td className="border border-slate-800 p-2 text-right font-mono font-semibold text-slate-900">{formatCurrencyUk(item.amount).replace(" грн", "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOTALS & SUM IN WORDS */}
      <div className="flex flex-col items-end mb-6 text-xs">
        <div className="flex justify-between w-full max-w-xs py-1 border-b border-slate-300 font-bold text-sm">
          <span>Всього до сплати:</span>
          <span className="font-mono text-base">{formatCurrencyUk(doc.totalAmount)}</span>
        </div>
        <div className="flex justify-between w-full max-w-xs py-1 text-slate-600">
          <span>Без ПДВ</span>
          <span>0,00 грн</span>
        </div>
      </div>

      <div className="mb-6 p-3 bg-slate-50 border border-slate-200 rounded text-xs">
        <span className="font-bold text-slate-700">Сума прописом: </span>
        <span className="font-medium text-slate-900 italic">{totalInWords}</span>
      </div>

      {/* ACT MANDATORY CLAUSE */}
      {!isInvoice && (
        <div className="mb-8 p-3 border-l-4 border-slate-800 bg-slate-50 text-xs text-slate-800 leading-relaxed font-medium">
          {doc.actText || "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має."}
        </div>
      )}

      {/* SIGNATURE BLOCK */}
      <div className="mt-12 pt-6 border-t border-slate-300 text-xs">
        <div className={`grid ${isInvoice ? "grid-cols-1" : "grid-cols-2"} gap-8`}>
          <div>
            <div className="font-bold text-slate-900 mb-2 uppercase tracking-wide">
              {isInvoice ? "Виписав(ла):" : "Виконавець:"}
            </div>
            <div className="mt-8 border-b border-slate-800 pb-1 flex justify-between items-end">
              <span className="text-[10px] text-slate-500">(підпис)</span>
              <span className="font-medium text-slate-900">{fop.fullName}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">М.П. (за наявності)</div>
          </div>

          {!isInvoice && (
            <div>
              <div className="font-bold text-slate-900 mb-2 uppercase tracking-wide">Замовник:</div>
              <div className="mt-8 border-b border-slate-800 pb-1 flex justify-between items-end">
                <span className="text-[10px] text-slate-500">(підпис)</span>
                <span className="font-medium text-slate-900">{buyer.contactPerson || buyer.name}</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-1">М.П. (за наявності)</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
