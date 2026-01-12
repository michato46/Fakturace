export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';
export type PaymentMethod = 'bank_transfer' | 'cash' | 'card';
export type VATRate = 0 | 12 | 21;
export type Unit = 'ks' | 'hod' | 'm²' | 'kg';
export type InvoiceTemplate = 'classic' | 'professional' | 'modern' | 'minimal' | 'elegant' | 'corporate' | 'creative' | 'bold' | 'simple';
export type VATPeriodType = 'monthly' | 'quarterly';
export type DocumentType = 'Faktura' | 'Daňový doklad' | 'Zálohová faktura' | 'Dobropis';
export type CreditNoteReason = 'Vrácení zboží' | 'Sleva' | 'Chybná fakturace' | 'Storno faktury' | 'Jiný důvod';

export interface Invoice {
  id: string;
  user_id: string | null;
  invoice_number: string;
  document_type: DocumentType;

  supplier_name: string | null;
  supplier_street: string | null;
  supplier_city: string | null;
  supplier_zip: string | null;
  supplier_ico: string | null;
  supplier_dic: string | null;
  supplier_phone: string | null;
  supplier_email: string | null;
  supplier_bank_account: string | null;

  client_name: string;
  client_ico: string | null;
  client_dic: string | null;
  client_address: string | null;
  client_street: string | null;
  client_city: string | null;
  client_zip: string | null;
  client_phone: string | null;
  client_email: string | null;

  issue_date: string;
  due_date: string;
  taxable_date: string | null;
  payment_method: string;
  variable_symbol: string | null;
  constant_symbol: string | null;
  payment_note: string | null;
  note: string | null;

  subtotal: number;
  vat_12: number;
  vat_21: number;
  total: number;
  status: InvoiceStatus;

  original_invoice_id: string | null;
  credit_note_reason: string | null;
  is_credit_note: boolean;
  proforma_id: string | null;

  created_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  name: string;
  quantity: number;
  unit: Unit;
  unit_price: number;
  vat_rate: VATRate;
  total: number;
}

export interface UserProfile {
  id: string;
  company_name: string | null;
  ico: string | null;
  dic: string | null;
  address: string | null;
  street: string | null;
  city: string | null;
  zip: string | null;
  bank_account: string | null;
  iban: string | null;
  swift: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  logo_url: string | null;
  signature_url: string | null;
  invoice_template: InvoiceTemplate | null;
  vat_payer: boolean | null;
  vat_period_type: VATPeriodType | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Receipt {
  id: string;
  user_id: string | null;
  invoice_id: string | null;
  receipt_number: string;
  issue_date: string;
  payer_name: string;
  payer_address: string | null;
  amount: number;
  amount_words: string;
  purpose: string;
  issued_by: string | null;
  created_at: string;
}

export interface DeliveryNote {
  id: string;
  user_id: string | null;
  invoice_id: string;
  delivery_number: string;
  delivery_date: string;
  delivery_name: string;
  delivery_address: string | null;
  delivery_contact: string | null;
  note: string | null;
  created_at: string;
}

export interface DeliveryNoteItem {
  id: string;
  delivery_note_id: string;
  invoice_item_id: string;
  name: string;
  quantity: number;
  unit: string;
  delivered_quantity: number;
  sort_order: number;
  created_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  ico: string;
  dic: string | null;
  street: string;
  city: string;
  zip: string;
  email: string | null;
  phone: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      invoices: {
        Row: Invoice;
        Insert: Omit<Invoice, 'id' | 'created_at'>;
        Update: Partial<Omit<Invoice, 'id' | 'created_at'>>;
      };
      invoice_items: {
        Row: InvoiceItem;
        Insert: Omit<InvoiceItem, 'id'>;
        Update: Partial<Omit<InvoiceItem, 'id'>>;
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'created_at' | 'updated_at'>;
        Update: Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>;
      };
      receipts: {
        Row: Receipt;
        Insert: Omit<Receipt, 'id' | 'created_at'>;
        Update: Partial<Omit<Receipt, 'id' | 'created_at'>>;
      };
      delivery_notes: {
        Row: DeliveryNote;
        Insert: Omit<DeliveryNote, 'id' | 'created_at'>;
        Update: Partial<Omit<DeliveryNote, 'id' | 'created_at'>>;
      };
      delivery_note_items: {
        Row: DeliveryNoteItem;
        Insert: Omit<DeliveryNoteItem, 'id' | 'created_at'>;
        Update: Partial<Omit<DeliveryNoteItem, 'id' | 'created_at'>>;
      };
      clients: {
        Row: Client;
        Insert: Omit<Client, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Client, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;
      };
    };
  };
}
