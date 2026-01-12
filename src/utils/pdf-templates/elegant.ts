import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateElegantHTML(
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
          font-family: Georgia, 'Times New Roman', serif;
          padding: 40px;
          color: #333;
          line-height: 1.6;
          background-color: #faf8f5;
        }

        .container {
          background-color: #ffffff;
          padding: 60px;
          border: 3px double #b8860b;
        }

        .header {
          text-align: center;
          margin-bottom: 50px;
          padding: 30px 0;
          border-top: 3px double #b8860b;
          border-bottom: 3px double #b8860b;
        }

        .header h1 {
          font-size: 36px;
          letter-spacing: 8px;
          color: #b8860b;
          margin-bottom: 10px;
        }

        .header .invoice-number {
          font-size: 18px;
          color: #666;
          letter-spacing: 2px;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 50px;
          gap: 60px;
        }

        .party {
          flex: 1;
          padding: 30px;
          border: 1px solid #e5e5e5;
          background-color: #fafafa;
        }

        .party h3 {
          font-size: 14px;
          text-transform: uppercase;
          color: #b8860b;
          margin-bottom: 20px;
          letter-spacing: 2px;
          border-bottom: 2px solid #b8860b;
          padding-bottom: 10px;
        }

        .party-details div {
          margin-bottom: 8px;
          font-size: 14px;
        }

        .divider {
          text-align: center;
          margin: 40px 0;
          border-bottom: 2px double #b8860b;
        }

        .items-section {
          margin-bottom: 40px;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
        }

        .items-table thead tr {
          border-bottom: 2px solid #b8860b;
        }

        .items-table th {
          padding: 15px 12px;
          text-align: left;
          font-weight: 600;
          color: #b8860b;
          font-size: 13px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .items-table td {
          padding: 15px 12px;
          border-bottom: 1px solid #e5e5e5;
        }

        .items-table .text-right {
          text-align: right;
        }

        .summary {
          margin-top: 40px;
          padding-top: 30px;
          border-top: 2px double #b8860b;
        }

        .summary-row {
          display: flex;
          justify-content: flex-end;
          padding: 8px 0;
          font-size: 14px;
        }

        .summary-row .label {
          min-width: 150px;
          text-align: right;
          padding-right: 30px;
        }

        .summary-row .value {
          min-width: 150px;
          text-align: right;
          font-weight: 600;
        }

        .summary-total {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 2px solid #b8860b;
          font-size: 20px;
          color: #b8860b;
        }

        .footer {
          margin-top: 50px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-top: 30px;
          border-top: 2px double #b8860b;
        }

        .payment-info {
          font-size: 14px;
        }

        .payment-info div {
          margin-bottom: 8px;
        }

        .payment-info strong {
          color: #b8860b;
        }

        .qr-code {
          text-align: right;
        }

        .qr-code img {
          width: 100px;
          height: 100px;
          border: 2px solid #b8860b;
          padding: 5px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>F A K T U R A</h1>
          <div class="invoice-number">${invoice.invoice_number}</div>
        </div>

        <div class="parties">
          <div class="party">
            <h3>Dodavatel</h3>
            <div class="party-details">
              <div><strong>${userProfile?.company_name || ''}</strong></div>
              <div>${userProfile?.street || ''}</div>
              <div>${userProfile?.zip || ''} ${userProfile?.city || ''}</div>
              ${userProfile?.ico ? `<div>IČO: ${userProfile.ico}</div>` : ''}
              ${userProfile?.dic ? `<div>DIČ: ${userProfile.dic}</div>` : ''}
            </div>
          </div>

          <div class="party">
            <h3>Odběratel</h3>
            <div class="party-details">
              <div><strong>${invoice.client_name}</strong></div>
              ${(invoice.client_address || '').split('\n').map(line => `<div>${line}</div>`).join('')}
              ${invoice.client_ico ? `<div>IČO: ${invoice.client_ico}</div>` : ''}
              ${invoice.client_dic ? `<div>DIČ: ${invoice.client_dic}</div>` : ''}
            </div>
          </div>
        </div>

        <div class="divider"></div>

        <div class="items-section">
          <table class="items-table">
            <thead>
              <tr>
                <th>Popis služby</th>
                <th class="text-right">Částka</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(item => `
                <tr>
                  <td>
                    <strong>${item.name}</strong><br>
                    <small>${item.quantity} ${item.unit}</small>
                  </td>
                  <td class="text-right">${formatCurrency(item.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="summary">
          ${invoice.subtotal > 0 ? `
            <div class="summary-row">
              <div class="label">Základ daně:</div>
              <div class="value">${formatCurrency(invoice.subtotal)}</div>
            </div>
          ` : ''}
          ${invoice.vat_21 > 0 ? `
            <div class="summary-row">
              <div class="label">DPH 21%:</div>
              <div class="value">${formatCurrency(invoice.vat_21)}</div>
            </div>
          ` : ''}
          ${invoice.vat_12 > 0 ? `
            <div class="summary-row">
              <div class="label">DPH 12%:</div>
              <div class="value">${formatCurrency(invoice.vat_12)}</div>
            </div>
          ` : ''}
          <div class="summary-row summary-total">
            <div class="label">Celkem k úhradě:</div>
            <div class="value">${formatCurrency(invoice.total)}</div>
          </div>
        </div>

        <div class="footer">
          <div class="payment-info">
            <div><strong>Platební údaje</strong></div>
            <div>Účet: ${userProfile?.bank_account || ''}</div>
            ${invoice.variable_symbol ? `<div>VS: ${invoice.variable_symbol}</div>` : ''}
            <div>Splatnost: ${formatDate(invoice.due_date)}</div>
          </div>

          ${qrCodeDataUrl ? `
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR platba" />
            </div>
          ` : ''}
        </div>
      </div>
    </body>
    </html>
  `;
}
