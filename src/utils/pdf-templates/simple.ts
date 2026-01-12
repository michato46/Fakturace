import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateSimpleHTML(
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
          margin-bottom: 40px;
        }

        .header h1 {
          font-size: 24px;
          margin-bottom: 5px;
        }

        .header .date {
          font-size: 14px;
          color: #666;
        }

        .divider {
          border-bottom: 1px solid #333;
          margin: 30px 0;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 40px;
        }

        .party {
          flex: 1;
        }

        .party h3 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 10px;
        }

        .party-details {
          font-size: 14px;
        }

        .party-details div {
          margin-bottom: 5px;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }

        .items-table thead {
          border-bottom: 1px solid #333;
        }

        .items-table th {
          padding: 10px 0;
          text-align: left;
          font-weight: 600;
          font-size: 13px;
        }

        .items-table td {
          padding: 12px 0;
          font-size: 14px;
        }

        .items-table .text-right {
          text-align: right;
        }

        .summary {
          margin-left: auto;
          width: 300px;
          padding-top: 20px;
          border-top: 1px solid #333;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 14px;
        }

        .summary-row.total {
          font-weight: 600;
          padding-top: 15px;
          margin-top: 15px;
          border-top: 1px solid #333;
        }

        .footer {
          margin-top: 60px;
          padding-top: 20px;
          border-top: 1px solid #333;
        }

        .payment-info {
          font-size: 14px;
        }

        .payment-info div {
          margin-bottom: 5px;
        }

        .qr-code {
          margin-top: 20px;
        }

        .qr-code img {
          width: 80px;
          height: 80px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Faktura č. ${invoice.invoice_number}</h1>
        <div class="date">Datum: ${formatDate(invoice.issue_date)}</div>
      </div>

      <div class="divider"></div>

      <div class="parties">
        <div class="party">
          <h3>Dodavatel:</h3>
          <div class="party-details">
            <div>${userProfile?.company_name || ''}</div>
            <div>${userProfile?.street || ''}</div>
            <div>${userProfile?.zip || ''} ${userProfile?.city || ''}</div>
            ${userProfile?.ico ? `<div>IČO: ${userProfile.ico}</div>` : ''}
          </div>
        </div>

        <div class="party">
          <h3>Odběratel:</h3>
          <div class="party-details">
            <div>${invoice.client_name}</div>
            ${(invoice.client_address || '').split('\n').map(line => `<div>${line}</div>`).join('')}
            ${invoice.client_ico ? `<div>IČO: ${invoice.client_ico}</div>` : ''}
          </div>
        </div>
      </div>

      <div class="divider"></div>

      <table class="items-table">
        <thead>
          <tr>
            <th>Položka</th>
            <th class="text-right">Množství</th>
            <th class="text-right">Cena</th>
            <th class="text-right">Celkem</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>${item.name}</td>
              <td class="text-right">${item.quantity} ${item.unit}</td>
              <td class="text-right">${formatCurrency(item.unit_price)}</td>
              <td class="text-right">${formatCurrency(item.total)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="summary">
        ${invoice.subtotal > 0 ? `
          <div class="summary-row">
            <div>Základ:</div>
            <div>${formatCurrency(invoice.subtotal)}</div>
          </div>
        ` : ''}
        ${invoice.vat_21 > 0 ? `
          <div class="summary-row">
            <div>DPH:</div>
            <div>${formatCurrency(invoice.vat_21 + invoice.vat_12)}</div>
          </div>
        ` : ''}
        <div class="summary-row total">
          <div>Celkem:</div>
          <div>${formatCurrency(invoice.total)}</div>
        </div>
      </div>

      <div class="divider"></div>

      <div class="footer">
        <div class="payment-info">
          <div><strong>Zaplaťte na účet:</strong> ${userProfile?.bank_account || ''}</div>
          ${invoice.variable_symbol ? `<div><strong>Variabilní symbol:</strong> ${invoice.variable_symbol}</div>` : ''}
          <div><strong>Splatnost:</strong> ${formatDate(invoice.due_date)}</div>
        </div>

        ${qrCodeDataUrl ? `
          <div class="qr-code">
            <img src="${qrCodeDataUrl}" alt="QR" />
          </div>
        ` : ''}
      </div>
    </body>
    </html>
  `;
}
