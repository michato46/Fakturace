import { supabase } from '../lib/supabase';

export interface NumberingSettings {
  id: string;
  user_id: string;
  prefix: string;
  year_format: 'YYYY' | 'YY';
  separator: string;
  next_number: number;
  reset_yearly: boolean;
  last_reset_year: number;
}

export async function getNumberingSettings(userId: string): Promise<NumberingSettings | null> {
  const { data, error } = await supabase
    .from('numbering_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching numbering settings:', error);
    return null;
  }

  return data;
}

export async function createDefaultNumberingSettings(userId: string): Promise<NumberingSettings | null> {
  const currentYear = new Date().getFullYear();

  const { data, error } = await supabase
    .from('numbering_settings')
    .insert({
      user_id: userId,
      prefix: '',
      year_format: 'YYYY',
      separator: '-',
      next_number: 1,
      reset_yearly: true,
      last_reset_year: currentYear,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating numbering settings:', error);
    return null;
  }

  return data;
}

export async function generateAutomaticInvoiceNumber(userId: string | null): Promise<string> {
  if (!userId) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
    return `${year}${month}${day}-${random}`;
  }

  let settings = await getNumberingSettings(userId);

  if (!settings) {
    settings = await createDefaultNumberingSettings(userId);
    if (!settings) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
      return `${year}${month}${day}-${random}`;
    }
  }

  const currentYear = new Date().getFullYear();
  let nextNumber = settings.next_number;

  if (settings.reset_yearly && settings.last_reset_year < currentYear) {
    nextNumber = 1;

    await supabase
      .from('numbering_settings')
      .update({
        next_number: nextNumber + 1,
        last_reset_year: currentYear,
      })
      .eq('id', settings.id);
  } else {
    await supabase
      .from('numbering_settings')
      .update({
        next_number: nextNumber + 1,
      })
      .eq('id', settings.id);
  }

  return formatInvoiceNumber(settings, nextNumber, currentYear);
}

export function formatInvoiceNumber(
  settings: NumberingSettings,
  number: number,
  year?: number
): string {
  const currentYear = year || new Date().getFullYear();
  const yearStr = settings.year_format === 'YYYY'
    ? String(currentYear)
    : String(currentYear).slice(-2);

  const numStr = String(number).padStart(3, '0');

  const parts: string[] = [];
  if (settings.prefix) {
    parts.push(settings.prefix);
  }
  parts.push(yearStr);
  parts.push(numStr);

  return parts.join(settings.separator);
}

export async function checkInvoiceNumberExists(invoiceNumber: string, userId: string | null): Promise<boolean> {
  const query = supabase
    .from('invoices')
    .select('id')
    .eq('invoice_number', invoiceNumber);

  if (userId) {
    query.eq('user_id', userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error('Error checking invoice number:', error);
    return false;
  }

  return !!data;
}

export function validateInvoiceNumber(invoiceNumber: string): { valid: boolean; error?: string } {
  if (!invoiceNumber || !invoiceNumber.trim()) {
    return { valid: false, error: 'Číslo faktury nesmí být prázdné' };
  }

  if (invoiceNumber.length > 20) {
    return { valid: false, error: 'Číslo faktury může obsahovat maximálně 20 znaků' };
  }

  if (!/^[a-zA-Z0-9\-\/]+$/.test(invoiceNumber)) {
    return { valid: false, error: 'Číslo faktury může obsahovat pouze písmena, čísla, pomlčku a lomítko' };
  }

  return { valid: true };
}

export function generateVariableSymbol(invoiceNumber: string): string {
  return invoiceNumber.replace(/[^a-zA-Z0-9]/g, '');
}
