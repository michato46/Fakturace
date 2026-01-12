import type { Invoice, InvoiceItem, UserProfile } from '../types/database';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase';
import { generateInvoiceHTML } from './pdf-templates';
import type { TemplateType } from './pdf-templates/template-config';

export async function generateInvoicePDFDataUrl(invoice: Invoice, items: InvoiceItem[], userProfile: UserProfile | null): Promise<string> {
  let qrCodeDataUrl = '';

  if (userProfile?.iban && invoice.variable_symbol) {
    try {
      const amountInCurrency = (invoice.total / 100).toFixed(2);
      const spdString = `SPD*1.0*ACC:${userProfile.iban}*AM:${amountInCurrency}*CC:CZK*X-VS:${invoice.variable_symbol}*MSG:Faktura ${invoice.invoice_number}`;
      qrCodeDataUrl = await QRCode.toDataURL(spdString, { width: 80, margin: 1 });
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  }

  let logoUrl = '';
  let signatureUrl = '';

  if (userProfile?.logo_url) {
    const { data } = supabase.storage
      .from('company-files')
      .getPublicUrl(userProfile.logo_url);
    logoUrl = data.publicUrl;
  }

  if (userProfile?.signature_url) {
    const { data } = supabase.storage
      .from('company-files')
      .getPublicUrl(userProfile.signature_url);
    signatureUrl = data.publicUrl;
  }

  const template = (userProfile?.invoice_template || 'classic') as TemplateType;
  const html = generateInvoiceHTML(invoice, items, userProfile, qrCodeDataUrl, template, logoUrl, signatureUrl);

  const blob = new Blob([html], { type: 'text/html' });
  return URL.createObjectURL(blob);
}

export async function exportInvoiceToPDF(invoice: Invoice, items: InvoiceItem[], userProfile: UserProfile | null) {
  const dataUrl = await generateInvoicePDFDataUrl(invoice, items, userProfile);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.top = '0';
  iframe.style.left = '0';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = 'none';
  iframe.style.zIndex = '9999';

  iframe.src = dataUrl;
  document.body.appendChild(iframe);

  iframe.onload = () => {
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(dataUrl);
      }, 1000);
    }, 250);
  };
}
