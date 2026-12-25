import React from "react";
import { Document } from "../types";
import { formatCurrencyUk, numberToWordsUk } from "../utils/numberToWordsUk";

interface DocumentPrintLayoutProps {
  document: Document;
  fallbackSignature?: string;
}

// Convert "DD.MM.YYYY" to Ukrainian long date e.g. "«25» серпня 2026 р."
function formatUkDateLong(dateStr: string): string {
  const months = [
    "січня", "лютого", "березня", "квітня", "травня", "червня",
    "липня", "серпня", "вересня", "жовтня", "листопада", "грудня",
  ];
  const parts = String(dateStr || "").split(".");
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

function extractCity(address?: string): string {
  if (!address) return "м. Київ";
  const match = address.match(/(?:м\.|місто)\s*([^,;]+)/i);
  if (match?.[1]) return `м. ${match[1].trim()}`;
  return "м. Київ";
}

function formatFopShort(fullName: string): string {
  const cleaned = String(fullName || "").replace(/^ФОП\s+/i, "").trim();
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[1][0]}. ${parts[2][0]}.`;
  }
  if (parts.length === 2) {
    return `${parts[0]} ${parts[1][0]}.`;
  }
  return cleaned || fullName;
}

export const DocumentPrintLayout: React.FC<DocumentPrintLayoutProps> = ({
  document: doc,
  fallbackSignature,
}) => {
  const isInvoice = doc.type === "INVOICE";
  const fop = doc.fopSnapshot;
  const buyer = doc.counterpartySnapshot;
  const signatureUrl =
    doc.includeSignature !== false ? fop.signatureDataUrl || fallbackSignature : undefined;
  const formattedDate = formatUkDateLong(doc.date);
  const totalInWords = numberToWordsUk(doc.totalAmount);

  // CLASSIC UKRAINIAN ACT TEMPLATE
  if (!isInvoice) {
    const city = extractCity(fop.address);
    const fopShort = formatFopShort(fop.fullName);
    const buyerDisplay = buyer.name || buyer.shortName || "";
    const actText =
      doc.actText ||
      "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має.";

    return (
      <div
        id="printable-document"
        className="bg-white text-slate-900 p-8 md:p-12 max-w-[800px] mx-auto text-[12.5px] leading-relaxed shadow-sm select-text border border-slate-200"
        style={{ fontFamily: "'Inter', 'Arial', sans-serif" }}
      >
        {/* CENTERED TITLE */}
        <div className="text-center mb-5">
          <h1 className="text-[20px] font-bold uppercase tracking-wide text-slate-900">
            АКТ № {doc.number}
          </h1>
          <div className="text-[13px] font-medium text-slate-800 mt-0.5">
            приймання-передачі наданих послуг (виконаних робіт)
          </div>
        </div>

        {/* CITY & DATE */}
        <div className="flex justify-between items-center text-[12.5px] text-slate-900 mb-5 pb-2 border-b border-slate-900">
          <span>{city}</span>
          <span>{formattedDate}</span>
        </div>

        {/* PREAMBLE */}
        <p className="text-[12.5px] text-slate-900 leading-relaxed mb-5 text-justify">
          Ми, що нижче підписалися: Виконавець —{" "}
          <span className="font-semibold">{fop.fullName}</span> (РНОКПП {fop.taxId}), з однієї сторони,
          та Замовник — <span className="font-semibold">{buyerDisplay}</span>
          {buyer.edrpou ? ` (ЄДРПОУ ${buyer.edrpou})` : ""}, з іншої сторони, склали цей Акт про те,
          що Виконавець надав, а Замовник прийняв такі послуги (роботи):
        </p>

        {/* CLEAN BORDERED TABLE (NO GREY FILLS) */}
        <div className="mb-5 overflow-x-auto">
          <table className="w-full border-collapse border border-slate-900 text-[12px]">
            <thead>
              <tr className="font-bold text-slate-900">
                <th className="border border-slate-900 px-1.5 py-1 w-9 text-center">№</th>
                <th className="border border-slate-900 px-2 py-1 text-left">
                  Найменування робіт / послуг
                </th>
                <th className="border border-slate-900 px-1.5 py-1 w-18 text-center">Од.</th>
                <th className="border border-slate-900 px-1.5 py-1 w-12 text-center">К-сть</th>
                <th className="border border-slate-900 px-2 py-1 w-24 text-right whitespace-nowrap">
                  Ціна, грн
                </th>
                <th className="border border-slate-900 px-2 py-1 w-24 text-right whitespace-nowrap">
                  Сума, грн
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.items.map((item, idx) => (
                <tr key={item.id || idx}>
                  <td className="border border-slate-900 px-1.5 py-1 text-center tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-900 px-2 py-1">{item.description}</td>
                  <td className="border border-slate-900 px-1.5 py-1 text-center">{item.unit}</td>
                  <td className="border border-slate-900 px-1.5 py-1 text-center tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="border border-slate-900 px-2 py-1 text-right tabular-nums whitespace-nowrap">
                    {formatCurrencyUk(item.price).replace(" грн", "")}
                  </td>
                  <td className="border border-slate-900 px-2 py-1 text-right tabular-nums whitespace-nowrap">
                    {formatCurrencyUk(item.amount).replace(" грн", "")}
                  </td>
                </tr>
              ))}
              <tr className="font-bold">
                <td
                  colSpan={5}
                  className="border border-slate-900 px-2 py-1 text-right text-slate-900"
                >
                  Всього (без ПДВ):
                </td>
                <td className="border border-slate-900 px-2 py-1 text-right tabular-nums whitespace-nowrap text-slate-900">
                  {formatCurrencyUk(doc.totalAmount).replace(" грн", "")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* TOTAL IN WORDS (PLAIN TEXT) */}
        <p className="text-[12.5px] text-slate-900 mb-3 leading-relaxed">
          Загальна вартість наданих послуг (виконаних робіт) становить:{" "}
          <span className="font-semibold italic">{totalInWords}</span> (без ПДВ).
        </p>

        {/* ACT CLAUSE (PLAIN TEXT, NO LEFT BAR, NO GREY FILL) */}
        <p className="text-[12.5px] text-slate-900 leading-relaxed mb-2">{actText}</p>
        <p className="text-[12.5px] text-slate-900 leading-relaxed mb-8">
          Цей Акт складено у двох примірниках, що мають однакову юридичну силу — по одному для кожної зі Сторін.
        </p>

        {/* REQUISITES & SIGNATURES */}
        <div className="pt-2">
          <div className="text-center text-[12px] font-bold uppercase tracking-wider text-slate-900 mb-5">
            Реквізити та підписи сторін
          </div>

          <div className="grid grid-cols-2 gap-10 text-[11.5px] leading-snug">
            {/* EXECUTOR */}
            <div className="flex flex-col justify-between">
              <div className="space-y-0.5 text-slate-900">
                <div className="font-bold uppercase text-[11.5px] mb-1.5">Виконавець:</div>
                <div className="font-semibold">{fop.fullName}</div>
                <div>РНОКПП (ІПН): <span className="tabular-nums">{fop.taxId}</span></div>
                <div>IBAN: <span className="tabular-nums">{fop.iban}</span></div>
                <div>{fop.bankName}</div>
                {fop.address && <div>Адреса: {fop.address}</div>}
                <div>Тел.: <span className="tabular-nums">{fop.phone}</span></div>
                {fop.email && <div>Email: {fop.email}</div>}
              </div>

              <div className="mt-14">
                <div className="relative border-b border-slate-900 pb-0.5 flex justify-between items-end min-h-[26px]">
                  {signatureUrl && (
                    <img
                      src={signatureUrl}
                      alt="Підпис ФОП"
                      className="pointer-events-none absolute left-11 -bottom-3 h-20 max-w-[175px] object-contain"
                    />
                  )}
                  <span className="text-[10px] text-slate-500">(підпис)</span>
                  <span className="font-medium text-slate-900 text-[11.5px]">{fopShort}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1">М.П. (за наявності)</div>
              </div>
            </div>

            {/* CUSTOMER */}
            <div className="flex flex-col justify-between">
              <div className="space-y-0.5 text-slate-900">
                <div className="font-bold uppercase text-[11.5px] mb-1.5">Замовник:</div>
                <div className="font-semibold">{buyerDisplay}</div>
                {buyer.edrpou && (
                  <div>
                    ЄДРПОУ: <span className="tabular-nums">{buyer.edrpou}</span>
                    {buyer.ipn ? (
                      <>
                        , ІПН: <span className="tabular-nums">{buyer.ipn}</span>
                      </>
                    ) : null}
                  </div>
                )}
                {buyer.address && <div>Адреса: {buyer.address}</div>}
                {buyer.contactPerson && <div>Контактна особа: {buyer.contactPerson}</div>}
                {buyer.phone && <div>Тел.: <span className="tabular-nums">{buyer.phone}</span></div>}
                {buyer.email && <div>Email: {buyer.email}</div>}
              </div>

              <div className="mt-14">
                <div className="border-b border-slate-900 pb-0.5 flex justify-between items-end min-h-[26px]">
                  <span className="text-[10px] text-slate-500">(підпис)</span>
                  <span className="font-medium text-slate-900 text-[11.5px]">
                    {buyer.contactPerson || ""}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1">М.П. (за наявності)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // INVOICE TEMPLATE (UNCHANGED)
  return (
    <div
      id="printable-document"
      className="bg-white text-slate-900 p-8 md:p-12 max-w-[800px] mx-auto text-sm leading-relaxed shadow-sm font-sans select-text border border-slate-200"
      style={{ fontFamily: "'Inter', 'Roboto', 'Arial', sans-serif" }}
    >
      {/* BANK DETAILS TABLE FOR INVOICE */}
      <div className="mb-6 border border-slate-800 rounded-sm overflow-hidden text-xs">
        <table className="w-full border-collapse">
          <tbody>
            <tr className="border-b border-slate-800">
              <td className="p-2 border-r border-slate-800 w-1/2 align-top">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Отримувач:</div>
                <div className="font-bold text-slate-900">{fop.fullName}</div>
                <div>РНОКПП (ІПН): <span className="tabular-nums">{fop.taxId}</span></div>
              </td>
              <td className="p-2 align-top">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Банк отримувача:</div>
                <div className="font-semibold text-slate-900">{fop.bankName}</div>
              </td>
            </tr>
            <tr>
              <td className="p-2 border-r border-slate-800 align-top">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Рахунок (IBAN):</div>
                <div className="tabular-nums font-bold text-slate-900 text-sm tracking-wide">{fop.iban}</div>
              </td>
              <td className="p-2 align-top">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Контакти отримувача:</div>
                <div>{fop.phone} | {fop.email}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* DOCUMENT TITLE */}
      <div className="text-center my-6 border-b-2 border-slate-900 pb-3">
        <h1 className="text-xl md:text-2xl font-bold uppercase tracking-wide text-slate-900">
          РАХУНОК НА ОПЛАТУ № {doc.number}
        </h1>
        <p className="text-sm text-slate-700 font-medium mt-1">від {formattedDate}</p>
      </div>

      {/* REQUISITES BLOCK */}
      <div className="grid grid-cols-1 gap-3 mb-6 text-xs leading-normal">
        <div className="flex border-b border-slate-200 pb-2">
          <div className="w-32 font-bold text-slate-700 shrink-0">Постачальник:</div>
          <div className="text-slate-900">
            <span className="font-bold">{fop.fullName}</span>, ІПН: {fop.taxId}, IBAN: {fop.iban}, в {fop.bankName}.
            {fop.address && <div>Адреса: {fop.address}</div>}
            <div>Тел: {fop.phone}, Email: {fop.email}</div>
          </div>
        </div>

        <div className="flex border-b border-slate-200 pb-2">
          <div className="w-32 font-bold text-slate-700 shrink-0">Покупець:</div>
          <div className="text-slate-900">
            <span className="font-bold">{buyer.shortName || buyer.name}</span>, ЄДРПОУ: {buyer.edrpou}
            {buyer.ipn && <span>, ІПН: {buyer.ipn}</span>}
            {buyer.address && <div>Адреса: {buyer.address}</div>}
            {buyer.contactPerson && <div>Контактна особа: {buyer.contactPerson}</div>}
          </div>
        </div>

        {doc.notes && (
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
              <tr key={item.id || idx} className="border-b border-slate-300">
                <td className="border border-slate-800 p-2 text-center">{idx + 1}</td>
                <td className="border border-slate-800 p-2 font-medium text-slate-900">{item.description}</td>
                <td className="border border-slate-800 p-2 text-center">{item.quantity}</td>
                <td className="border border-slate-800 p-2 text-center">{item.unit}</td>
                <td className="border border-slate-800 p-2 text-right tabular-nums text-slate-900">
                  {formatCurrencyUk(item.price).replace(" грн", "")}
                </td>
                <td className="border border-slate-800 p-2 text-right tabular-nums font-semibold text-slate-900">
                  {formatCurrencyUk(item.amount).replace(" грн", "")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOTALS & SUM IN WORDS */}
      <div className="flex flex-col items-end mb-6 text-xs">
        <div className="flex justify-between w-full max-w-xs py-1 border-b border-slate-300 font-bold text-sm">
          <span>Всього до сплати:</span>
          <span className="tabular-nums text-base">{formatCurrencyUk(doc.totalAmount)}</span>
        </div>
        <div className="flex justify-between w-full max-w-xs py-1 text-slate-600">
          <span>Без ПДВ</span>
          <span>0,00 грн</span>
        </div>
      </div>

      <div className="mb-6 py-1 text-xs">
        <span className="font-bold text-slate-700">Сума прописом: </span>
        <span className="font-medium text-slate-900 italic">{totalInWords}</span>
      </div>

      {/* SIGNATURE BLOCK */}
      <div className="mt-12 pt-6 border-t border-slate-300 text-xs">
        <div className="grid grid-cols-1 gap-8">
          <div>
            <div className="font-bold text-slate-900 mb-2 uppercase tracking-wide">Виписав(ла):</div>
            <div className="relative mt-16 border-b border-slate-800 pb-1 flex justify-between items-end min-h-[28px]">
              {signatureUrl && (
                <img
                  src={signatureUrl}
                  alt="Підпис ФОП"
                  className="pointer-events-none absolute left-14 -bottom-4 h-24 max-w-[240px] object-contain"
                />
              )}
              <span className="text-[10px] text-slate-500">(підпис)</span>
              <span className="font-medium text-slate-900">{fop.fullName}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">М.П. (за наявності)</div>
          </div>
        </div>
      </div>
    </div>
  );
};
