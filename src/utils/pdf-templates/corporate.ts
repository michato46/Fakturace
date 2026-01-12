import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateCorporateHTML(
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
          font-family: Arial, Calibri, sans-serif;
          color: #333;
          line-height: 1.6;
        }

        .header-bar {
          background-color: #4a4a4a;
          color: white;
          padding: 30px 40px;
        }

        .header-bar h1 {
          font-size: 24px;
          margin-bottom: 5px;
        }

        .header-bar .company-info {
          font-size: 12px;
          color: #e5e5e5;
        }

        .content {
          padding: 40px;
        }

        .invoice-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 3px solid #4a4a4a;
        }

        .invoice-header h2 {
          font-size: 28px;
          color: #4a4a4a;
        }

        .invoice-meta {
          text-align: right;
          font-size: 14px;
        }

        .invoice-meta div {
          margin-bottom: 5px;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          gap: 30px;
        }

        .party {
          flex: 1;
          background-color: #f5f5f5;
          padding: 20px;
          border-left: 4px solid #4a4a4a;
        }

        .party h3 {
          font-size: 12px;
          text-transform: uppercase;
          color: #4a4a4a;
          margin-bottom: 15px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .party-details {
          font-size: 13px;
        }

        .party-details div {
          margin-bottom: 5px;
        }

        .payment-box {
          background-color: #f5f5f5;
          padding: 20px;
          border-left: 4px solid #4a4a4a;
          margin-bottom: 30px;
          display: flex;
          justify-content: space-between;
        }

        .payment-box h3 {
          font-size: 12px;
          text-transform: uppercase;
          color: #4a4a4a;
          margin-bottom: 10px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        .payment-details {
          flex: 1;
          font-size: 13px;
        }

        .payment-details div {
          margin-bottom: 5px;
        }

        .items-section {
          margin-bottom: 30px;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          border: 2px solid #4a4a4a;
        }

        .items-table thead {
          background-color: #4a4a4a;
          color: white;
        }

        .items-table th {
          padding: 12px;
          text-align: left;
          font-weight: 600;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .items-table td {
          padding: 12px;
          border-bottom: 1px solid #e5e5e5;
          font-size: 13px;
        }

        .items-table tbody tr:nth-child(even) {
          background-color: #f9f9f9;
        }

        .items-table .text-right {
          text-align: right;
        }

        .items-table .text-center {
          text-align: center;
        }

        .summary {
          margin-left: auto;
          width: 400px;
          background-color: #4a4a4a;
          color: white;
          padding: 20px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 13px;
          border-bottom: 1px solid #666;
        }

        .summary-total {
          font-size: 20px;
          font-weight: 700;
          padding-top: 15px;
          margin-top: 15px;
          border-top: 2px solid white;
        }

        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 3px solid #4a4a4a;
          display: flex;
          justify-content: flex-end;
        }

        .qr-code img {
          width: 100px;
          height: 100px;
        }

        .footer-bar {
          background-color: #4a4a4a;
          color: white;
          padding: 20px 40px;
          text-align: center;
          font-size: 11px;
          margin-top: 40px;
        }
      </style>
    </head>
    <body>
      <div class="header-bar">
        <h1>${userProfile?.company_name || ''}</h1>
        <div class="company-info">
          ${userProfile?.street || ''}, ${userProfile?.zip || ''} ${userProfile?.city || ''} |
          IČ: ${userProfile?.ico || ''} |
          ${userProfile?.dic ? `DIČ: ${userProfile.dic}` : ''}
        </div>
      </div>

      <div class="content">
        <div class="invoice-header">
          <h2>FAKTURA č. ${invoice.invoice_number}</h2>
          <div class="invoice-meta">
            <div><strong>Datum vystavení:</strong> ${formatDate(invoice.issue_date)}</div>
            ${invoice.variable_symbol ? `<div><strong>Variabilní symbol:</strong> ${invoice.variable_symbol}</div>` : ''}
          </div>
        </div>

        <div class="parties">
          <div class="party">
            <h3>Odběratel:</h3>
            <div class="party-details">
              <div><strong>${invoice.client_name}</strong></div>
              ${(invoice.client_address || '').split('\n').map(line => `<div>${line}</div>`).join('')}
              ${invoice.client_ico ? `<div>IČ: ${invoice.client_ico}</div>` : ''}
              ${invoice.client_dic ? `<div>DIČ: ${invoice.client_dic}</div>` : ''}
            </div>
          </div>

          <div class="payment-box">
            <div>
              <h3>Platební údaje:</h3>
              <div class="payment-details">
                <div><strong>Banka:</strong> ${userProfile?.bank_account?.split('/')[1] ? 'Fio banka' : ''}</div>
                <div><strong>Účet:</strong> ${userProfile?.bank_account || ''}</div>
                ${invoice.variable_symbol ? `<div><strong>VS:</strong> ${invoice.variable_symbol}</div>` : ''}
                <div><strong>Splatnost:</strong> ${formatDate(invoice.due_date)}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="items-section">
          <table class="items-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Popis</th>
                <th class="text-center">MJ</th>
                <th class="text-center">Počet</th>
                <th class="text-right">Cena</th>
                <th class="text-right">Celkem</th>
              </tr>
            </thead>
            <tbody>
              ${items.map((item, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td>${item.name}</td>
                  <td class="text-center">${item.unit}</td>
                  <td class="text-center">${item.quantity}</td>
                  <td class="text-right">${formatCurrency(item.unit_price)}</td>
                  <td class="text-right">${formatCurrency(item.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="summary">
          ${invoice.subtotal > 0 ? `
            <div class="summary-row">
              <div>Základ DPH</div>
              <div>${formatCurrency(invoice.subtotal)}</div>
            </div>
          ` : ''}
          ${invoice.vat_21 > 0 ? `
            <div class="summary-row">
              <div>DPH 21%</div>
              <div>${formatCurrency(invoice.vat_21)}</div>
            </div>
          ` : ''}
          ${invoice.vat_12 > 0 ? `
            <div class="summary-row">
              <div>DPH 12%</div>
              <div>${formatCurrency(invoice.vat_12)}</div>
            </div>
          ` : ''}
          <div class="summary-row summary-total">
            <div>CELKEM K ÚHRADĚ</div>
            <div>${formatCurrency(invoice.total)}</div>
          </div>
        </div>

        <div class="footer">
          ${qrCodeDataUrl ? `
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR platba" />
            </div>
          ` : ''}
        </div>
      </div>

      <div class="footer-bar">
        ${userProfile?.company_name || ''} | ${userProfile?.email || ''} | ${userProfile?.phone || ''}
      </div>
    </body>
    </html>
  `;
}
