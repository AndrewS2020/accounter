export interface FopDetails {
  fullName: string;
  taxId: string; // РНОКПП (ІПН) - 10 digits
  iban: string; // UA...
  bankName: string;
  phone: string;
  email: string;
  address?: string;
  signatureDataUrl?: string; // PNG data URL of drawn signature
}

export interface Counterparty {
  id: string;
  name: string; // Юридичне найменування
  shortName?: string; // Скорочена назва (для таблиць / шапки документів)
  edrpou: string; // Код ЄДРПОУ (8 цифр)
  ipn?: string; // ІПН (10 цифр)
  address: string; // Юридична адреса
  actualAddress?: string; // Фактична адреса
  contactPerson: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

export type DocumentType = 'INVOICE' | 'ACT';

export interface ServiceItem {
  id: string;
  description: string;
  unit: string; // "послуга", "год", "шт"
  quantity: number;
  price: number;
  amount: number;
}

export interface Document {
  id: string;
  type: DocumentType; // INVOICE = Рахунок на оплату, ACT = Акт наданих послуг
  number: string; // e.g. "2026-001"
  year: number; // e.g. 2026
  date: string; // format "ДД.ММ.РРРР"
  counterpartyId: string;
  counterpartySnapshot: Counterparty;
  fopSnapshot: FopDetails;
  items: ServiceItem[];
  totalAmount: number;
  notes?: string;
  actText?: string;
  includeSignature?: boolean;
  createdAt: string;
}

export interface AppSettings {
  defaultInvoiceNotes: string;
  defaultActText: string;
  autoYearPrefix: boolean;
}

export interface AppData {
  fopDetails: FopDetails;
  counterparties: Counterparty[];
  documents: Document[];
  settings: AppSettings;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actionsPerformed?: string[];
}
