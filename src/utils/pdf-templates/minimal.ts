import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateMinimalHTML(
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
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          font-weight: 300;
          padding: 80px 60px;
          color: #333;
          line-height: 2;
        }

        .header {
          margin-bottom: 80px;
        }

        .header h1 {
          font-size: 28px;
          font-weight: 300;
          color: #333;
          margin-bottom: 60px;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 80px;
        }

        .party {
          flex: 1;
        }

        .party-details {
          font-size: 14px;
          line-height: 1.8;
        }

        .party-details div {
          margin-bottom: 5px;
        }

        .items {
          margin-bottom: 80px;
        }

        .item {
          display: flex;
          justify-content: space-between;
          padding: 20px 0;
          font-size: 14px;
        }

        .item-name {
          flex: 2;
        }

        .item-quantity {
          flex: 1;
          text-align: right;
          color: #666;
        }

        .item-total {
          flex: 1;
          text-align: right;
          font-weight: 400;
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
          padding: 10px 0;
          font-size: 14px;
        }

        .summary-total {
          font-size: 18px;
          font-weight: 400;
          padding-top: 20px;
          margin-top: 20px;
        }

        .footer {
          margin-top: 80px;
          display: flex;
          justify-content: space-between;
          font-size: 14px;
        }

        .payment-info {
          flex: 1;
        }

        .qr-code {
          flex: 0 0 auto;
        }

        .qr-code img {
          width: 80px;
          height: 80px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Faktura ${invoice.invoice_number}</h1>
      </div>

      <div class="parties">
        <div class="party">
          <div class="party-details">
            <div><strong>${userProfile?.company_name || ''}</strong></div>
            <div>${userProfile?.street || ''}</div>
            <div>${userProfile?.zip || ''} ${userProfile?.city || ''}</div>
          </div>
        </div>

        <div class="party">
          <div class="party-details">
            <div><strong>${invoice.client_name}</strong></div>
            <div>${(invoice.client_address || '').split('\n')[0]}</div>
            <div>${(invoice.client_address || '').split('\n')[1] || ''}</div>
          </div>
        </div>
      </div>

      <div class="items">
        ${items.map(item => `
          <div class="item">
            <div class="item-name">${item.name}</div>
            <div class="item-quantity">${item.quantity} × ${formatCurrency(item.unit_price)}</div>
            <div class="item-total">${formatCurrency(item.total)}</div>
          </div>
        `).join('')}
      </div>

      <div class="summary">
        <div class="summary-row summary-total">
          <div>Celkem</div>
          <div>${formatCurrency(invoice.total)}</div>
        </div>
      </div>

      <div class="footer">
        <div class="payment-info">
          <div>Splatnost ${formatDate(invoice.due_date)}</div>
          <div>Účet ${userProfile?.bank_account || ''}</div>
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
