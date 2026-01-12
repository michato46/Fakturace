import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateBoldHTML(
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
          font-family: Arial, 'Helvetica Neue', sans-serif;
          color: #000;
          line-height: 1.6;
        }

        .header {
          background-color: #000;
          color: white;
          padding: 50px 40px;
        }

        .header h1 {
          font-size: 48px;
          font-weight: 900;
          letter-spacing: 3px;
          margin-bottom: 10px;
        }

        .header .invoice-number {
          font-size: 24px;
          font-weight: 700;
          color: #ef4444;
        }

        .content {
          padding: 40px;
        }

        .section-header {
          background-color: #000;
          color: white;
          padding: 15px 20px;
          font-size: 16px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 2px;
          margin-bottom: 20px;
          border-left: 6px solid #ef4444;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 40px;
          gap: 40px;
        }

        .party {
          flex: 1;
          padding: 25px;
          border: 3px solid #000;
          background-color: #f5f5f5;
        }

        .party h3 {
          font-size: 14px;
          font-weight: 900;
          text-transform: uppercase;
          margin-bottom: 15px;
          letter-spacing: 1px;
        }

        .party-details {
          font-size: 14px;
          line-height: 1.8;
        }

        .party-details div {
          margin-bottom: 5px;
        }

        .party-details strong {
          font-weight: 900;
        }

        .items-section {
          margin-bottom: 40px;
        }

        .item {
          border-bottom: 3px solid #f5f5f5;
          padding: 25px 0;
        }

        .item:last-child {
          border-bottom: 3px solid #000;
        }

        .item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }

        .item-name {
          font-size: 24px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .item-price {
          font-size: 28px;
          font-weight: 900;
        }

        .item-details {
          font-size: 14px;
          color: #666;
        }

        .summary {
          background-color: #000;
          color: white;
          padding: 40px;
          margin-top: 40px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 12px 0;
          font-size: 16px;
          font-weight: 700;
        }

        .summary-total {
          font-size: 36px;
          font-weight: 900;
          padding-top: 25px;
          margin-top: 25px;
          border-top: 3px solid #ef4444;
          color: #ef4444;
        }

        .footer {
          margin-top: 40px;
          padding: 30px 40px;
          background-color: #f5f5f5;
          border: 3px solid #000;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .payment-info {
          font-size: 14px;
          font-weight: 700;
        }

        .payment-info div {
          margin-bottom: 8px;
        }

        .payment-info strong {
          font-weight: 900;
        }

        .qr-code {
          border: 3px solid #000;
          padding: 10px;
          background-color: white;
        }

        .qr-code img {
          width: 100px;
          height: 100px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>FAKTURA</h1>
        <div class="invoice-number">#${invoice.invoice_number}</div>
      </div>

      <div class="content">
        <div class="section-header">▌DODAVATEL</div>

        <div style="padding: 25px; background-color: #f5f5f5; margin-bottom: 40px;">
          <div style="font-size: 14px; line-height: 1.8;">
            <div><strong>${userProfile?.company_name || ''}</strong></div>
            <div>${userProfile?.street || ''}, ${userProfile?.zip || ''} ${userProfile?.city || ''}</div>
            ${userProfile?.ico ? `<div>IČO: ${userProfile.ico}</div>` : ''}
          </div>
        </div>

        <div class="section-header">▌ODBĚRATEL</div>

        <div style="padding: 25px; background-color: #f5f5f5; margin-bottom: 40px;">
          <div style="font-size: 14px; line-height: 1.8;">
            <div><strong>${invoice.client_name}</strong></div>
            ${(invoice.client_address || '').split('\n').map(line => `<div>${line}</div>`).join('')}
            ${invoice.client_ico ? `<div>IČO: ${invoice.client_ico}</div>` : ''}
          </div>
        </div>

        <div class="section-header">▌POLOŽKY</div>

        <div class="items-section">
          ${items.map(item => `
            <div class="item">
              <div class="item-header">
                <div class="item-name">${item.name}</div>
                <div class="item-price">${formatCurrency(item.total)}</div>
              </div>
              <div class="item-details">
                ${item.quantity} ${item.unit}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="summary">
          <div class="summary-row summary-total">
            <div>CELKEM K ÚHRADĚ</div>
            <div>${formatCurrency(invoice.total)}</div>
          </div>
        </div>

        <div class="footer">
          <div class="payment-info">
            <div>Účet: ${userProfile?.bank_account || ''} | VS: ${invoice.variable_symbol || ''} | Splatnost: ${formatDate(invoice.due_date)}</div>
          </div>

          ${qrCodeDataUrl ? `
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR" />
            </div>
          ` : ''}
        </div>
      </div>
    </body>
    </html>
  `;
}
