import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

const paymentMethodLabels: Record<string, string> = {
  bank_transfer: 'Bankovní převod',
  cash: 'Hotovost',
  card: 'Karta',
};

export function generateClassicHTML(
  invoice: Invoice,
  items: InvoiceItem[],
  userProfile: UserProfile | null,
  qrCodeDataUrl: string,
  logoUrl: string = '',
  signatureUrl: string = ''
): string {
  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Faktura ${invoice.invoice_number}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          padding: 40px;
          color: #333;
          line-height: 1.6;
        }

        .header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 40px;
          padding-bottom: 20px;
          border-bottom: 2px solid #333;
        }

        .header h1 {
          font-size: 32px;
          margin-bottom: 10px;
        }

        .invoice-info {
          text-align: right;
        }

        .invoice-info div {
          margin-bottom: 5px;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 40px;
          gap: 40px;
        }

        .party {
          flex: 1;
        }

        .party h3 {
          font-size: 14px;
          text-transform: uppercase;
          color: #666;
          margin-bottom: 10px;
        }

        .party-details div {
          margin-bottom: 5px;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }

        .items-table th {
          background-color: #f5f5f5;
          padding: 12px;
          text-align: left;
          font-weight: 600;
          border-bottom: 2px solid #ddd;
        }

        .items-table td {
          padding: 12px;
          border-bottom: 1px solid #eee;
        }

        .items-table th:nth-child(2),
        .items-table td:nth-child(2),
        .items-table th:nth-child(4),
        .items-table td:nth-child(4),
        .items-table th:nth-child(5),
        .items-table td:nth-child(5),
        .items-table th:nth-child(6),
        .items-table td:nth-child(6) {
          text-align: right;
        }

        .items-table th:nth-child(3),
        .items-table td:nth-child(3) {
          text-align: center;
        }

        .totals {
          margin-left: auto;
          width: 300px;
        }

        .totals-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
        }

        .totals-row.total {
          border-top: 2px solid #333;
          font-size: 20px;
          font-weight: bold;
          padding-top: 12px;
          margin-top: 8px;
        }

        .payment-info {
          margin-top: 40px;
          padding: 20px;
          background-color: #f9f9f9;
          border: 1px solid #ddd;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .payment-details {
          flex: 1;
        }

        .payment-details div {
          margin-bottom: 5px;
        }

        .qr-code {
          text-align: center;
        }

        .qr-code img {
          width: 100px;
          height: 100px;
          display: block;
        }

        .qr-code p {
          font-size: 10px;
          margin-top: 4px;
        }

        .footer {
          margin-top: 60px;
          padding-top: 20px;
          border-top: 1px solid #ddd;
          font-size: 12px;
          color: #666;
          text-align: center;
        }

        @media print {
          body {
            padding: 20px;
          }

          @page {
            margin: 20mm;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div style="display: flex; align-items: center; gap: 20px;">
          ${logoUrl ? `<img src="${logoUrl}" alt="Logo" style="max-height: 60px; max-width: 150px; object-fit: contain;" />` : ''}
          <div>
            <h1 style="${invoice.is_credit_note ? 'color: #ea580c;' : invoice.document_type === 'Zálohová faktura' ? 'color: #9333ea;' : ''}">${invoice.is_credit_note ? 'DOBROPIS' : invoice.document_type === 'Zálohová faktura' ? 'ZÁLOHOVÁ FAKTURA' : 'FAKTURA'}</h1>
            <div style="font-size: 18px; font-weight: 600;">${invoice.is_credit_note ? 'Opravný daňový doklad' : invoice.document_type === 'Zálohová faktura' ? 'Zálohový daňový doklad' : 'Daňový doklad'} č. ${invoice.invoice_number}</div>
            ${invoice.is_credit_note && invoice.credit_note_reason ? `<div style="font-size: 14px; color: #666; margin-top: 5px;">Důvod: ${invoice.credit_note_reason}</div>` : ''}
          </div>
        </div>
        <div class="invoice-info">
          <div><strong>Datum vystavení:</strong> ${formatDate(invoice.issue_date)}</div>
          ${!invoice.is_credit_note ? `<div><strong>Datum splatnosti:</strong> ${formatDate(invoice.due_date)}</div>` : ''}
          <div><strong>Forma úhrady:</strong> ${paymentMethodLabels[invoice.payment_method] || invoice.payment_method}</div>
          ${invoice.variable_symbol ? `<div><strong>Variabilní symbol:</strong> ${invoice.variable_symbol}</div>` : ''}
        </div>
      </div>

      <div class="parties">
        <div class="party">
          <h3>Dodavatel</h3>
          <div class="party-details">
            ${userProfile?.company_name ? `<div style="font-weight: 600; font-size: 16px; margin-bottom: 8px;">${userProfile.company_name}</div>` : ''}
            ${userProfile?.address ? `<div style="white-space: pre-line;">${userProfile.address}</div>` : ''}
            ${userProfile?.ico ? `<div>IČ: ${userProfile.ico}</div>` : ''}
            ${userProfile?.dic ? `<div>DIČ: ${userProfile.dic}</div>` : ''}
            ${userProfile?.email ? `<div>${userProfile.email}</div>` : ''}
          </div>
        </div>
        <div class="party">
          <h3>Odběratel</h3>
          <div class="party-details">
            <div style="font-weight: 600; font-size: 16px; margin-bottom: 8px;">${invoice.client_name}</div>
            ${invoice.client_address ? `<div style="white-space: pre-line;">${invoice.client_address}</div>` : ''}
            ${invoice.client_ico ? `<div>IČ: ${invoice.client_ico}</div>` : ''}
            ${invoice.client_dic ? `<div>DIČ: ${invoice.client_dic}</div>` : ''}
            ${invoice.client_email ? `<div>${invoice.client_email}</div>` : ''}
          </div>
        </div>
      </div>

      <table class="items-table">
        <thead>
          <tr>
            <th>Název</th>
            <th>Množství</th>
            <th>Jednotka</th>
            <th>Cena/jedn.</th>
            <th>DPH</th>
            <th>Celkem</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${item.quantity}</td>
              <td>${item.unit}</td>
              <td>${formatCurrency(item.unit_price)}</td>
              <td>${item.vat_rate}%</td>
              <td><strong>${formatCurrency(item.total)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="totals">
        <div class="totals-row">
          <span>Základ:</span>
          <span><strong>${formatCurrency(invoice.subtotal)}</strong></span>
        </div>
        ${invoice.vat_12 > 0 ? `
          <div class="totals-row">
            <span>DPH 12%:</span>
            <span><strong>${formatCurrency(invoice.vat_12)}</strong></span>
          </div>
        ` : ''}
        ${invoice.vat_21 > 0 ? `
          <div class="totals-row">
            <span>DPH 21%:</span>
            <span><strong>${formatCurrency(invoice.vat_21)}</strong></span>
          </div>
        ` : ''}
        <div class="totals-row total">
          <span>Celkem k úhradě:</span>
          <span>${formatCurrency(invoice.total)}</span>
        </div>
      </div>

      ${userProfile?.iban || qrCodeDataUrl ? `
        <div class="payment-info">
          <div class="payment-details">
            <h3 style="margin-bottom: 10px;">Platební údaje</h3>
            ${userProfile?.bank_account ? `<div><strong>Účet:</strong> ${userProfile.bank_account}</div>` : ''}
            ${userProfile?.iban ? `<div><strong>IBAN:</strong> ${userProfile.iban}</div>` : ''}
            ${invoice.variable_symbol ? `<div><strong>VS:</strong> ${invoice.variable_symbol}</div>` : ''}
          </div>
          ${qrCodeDataUrl ? `
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR Platba">
              <p>QR platba</p>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="footer">
        ${signatureUrl ? `<div style="margin-bottom: 20px; text-align: center;"><img src="${signatureUrl}" alt="Podpis" style="max-height: 80px; max-width: 200px; object-fit: contain;" /></div>` : ''}
        <p>Děkujeme za Vaši objednávku</p>
        <p style="margin-top: 10px;">Strana 1/1</p>
      </div>
    </body>
    </html>
  `;
}
