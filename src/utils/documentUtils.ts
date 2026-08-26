import { AppData, Document, DocumentType, FopDetails, AppSettings } from "../types";

export const DEFAULT_FOP_DETAILS: FopDetails = {
  fullName: "ФОП Коваленко Олександр Сергійович",
  taxId: "3124567890",
  iban: "UA82305299000002600123456789",
  bankName: "АТ КБ 'ПРИВАТБАНК'",
  phone: "+380 67 123 45 67",
  email: "fop.kovalenko@gmail.com",
  address: "Україна, м. Київ, вул. Лесі Українки, буд. 12, кв. 45",
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultInvoiceNotes: "Оплата згідно рахунку. Без ПДВ (ФОП на спрощеній системі оподаткування, 3 група, 5%).",
  defaultActText: "Послуги надані в повному обсязі та в установлені строки. Замовник претензій щодо обсягу, якості та строків надання послуг не має.",
  autoYearPrefix: true,
};

export function getTodayFormatted(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

export function getCurrentYear(): number {
  return new Date().getFullYear();
}

/**
 * Generates the next document number for the given type and year.
 * Format: 2026-001, 2026-002
 */
export function generateNextDocumentNumber(documents: Document[], type: DocumentType, year: number = getCurrentYear()): string {
  const yearDocs = documents.filter((doc) => doc.type === type && doc.year === year);
  let maxSeq = 0;

  yearDocs.forEach((doc) => {
    // try matching pattern "YYYY-XXX" or extracting ending sequence
    const parts = doc.number.split("-");
    if (parts.length >= 2) {
      const seq = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    } else {
      const seq = parseInt(doc.number, 10);
      if (!isNaN(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  });

  const nextSeq = maxSeq + 1;
  const seqPadded = String(nextSeq).padStart(3, "0");
  return `${year}-${seqPadded}`;
}

/**
 * Generates initial demo data for a clean first load.
 */
export function getInitialAppData(): AppData {
  const year = getCurrentYear();
  const today = getTodayFormatted();

  const c1 = {
    id: "cnt-1",
    name: "ТОВАРИСТВО З ОБМЕЖЕНОЮ ВІДПОВІДАЛЬНІСТЮ 'ТЕХНОЛОГІЧНІ ІННОВАЦІЇ'",
    shortName: "ТОВ «Технологічні інновації»",
    edrpou: "39482019",
    ipn: "394820119178",
    address: "01001, м. Київ, вул. Хрещатик, буд. 22",
    actualAddress: "01001, м. Київ, вул. Хрещатик, буд. 24, оф. 5",
    contactPerson: "Шевченко Ігор Дмитрович",
    phone: "+380 44 234 56 78",
    email: "info@tech-innovations.ua",
    createdAt: new Date().toISOString(),
  };

  const c2 = {
    id: "cnt-2",
    name: "ТОВАРИСТВО З ОБМЕЖЕНОЮ ВІДПОВІДАЛЬНІСТЮ 'МЕДІА СТУДІЯ'",
    shortName: "ТОВ «Медіа Студія»",
    edrpou: "41920384",
    ipn: "419203845211",
    address: "03056, м. Київ, пр-т Перемоги, буд. 37",
    contactPerson: "Бондаренко Олена Ігорівна",
    phone: "+380 50 987 65 43",
    email: "contact@mediastudio.ua",
    createdAt: new Date().toISOString(),
  };

  const doc1: Document = {
    id: "doc-1",
    type: "INVOICE",
    number: `${year}-001`,
    year: year,
    date: today,
    counterpartyId: c1.id,
    counterpartySnapshot: c1,
    fopSnapshot: DEFAULT_FOP_DETAILS,
    items: [
      {
        id: "item-1",
        description: "Розробка програмного забезпечення (веб-сервіс)",
        unit: "послуга",
        quantity: 1,
        price: 25000,
        amount: 25000,
      },
      {
        id: "item-2",
        description: "Консультаційні послуги з системного адміністрування",
        unit: "год",
        quantity: 10,
        price: 1000,
        amount: 10000,
      },
    ],
    totalAmount: 35000,
    notes: DEFAULT_SETTINGS.defaultInvoiceNotes,
    createdAt: new Date().toISOString(),
  };

  const doc2: Document = {
    id: "doc-2",
    type: "ACT",
    number: `${year}-001`,
    year: year,
    date: today,
    counterpartyId: c1.id,
    counterpartySnapshot: c1,
    fopSnapshot: DEFAULT_FOP_DETAILS,
    items: [
      {
        id: "item-1",
        description: "Розробка програмного забезпечення (веб-сервіс)",
        unit: "послуга",
        quantity: 1,
        price: 25000,
        amount: 25000,
      },
    ],
    totalAmount: 25000,
    actText: DEFAULT_SETTINGS.defaultActText,
    createdAt: new Date().toISOString(),
  };

  return {
    fopDetails: DEFAULT_FOP_DETAILS,
    counterparties: [c1, c2],
    documents: [doc1, doc2],
    settings: DEFAULT_SETTINGS,
  };
}
