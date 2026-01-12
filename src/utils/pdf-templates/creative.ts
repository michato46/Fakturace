import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

export function generateCreativeHTML(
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
          font-family: 'Helvetica Neue', Arial, sans-serif;
          padding: 40px;
          color: #374151;
          line-height: 1.6;
          background: linear-gradient(135deg, #faf5ff 0%, #ffffff 100%);
        }

        .container {
          max-width: 800px;
          margin: 0 auto;
          background-color: white;
          padding: 50px;
          border-radius: 20px;
          box-shadow: 0 10px 40px rgba(139, 92, 246, 0.1);
        }

        .header {
          text-align: center;
          margin-bottom: 50px;
          position: relative;
        }

        .header::before {
          content: '';
          position: absolute;
          top: -20px;
          left: 0;
          right: 0;
          height: 6px;
          background: linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%);
          border-radius: 3px;
        }

        .header h1 {
          font-size: 40px;
          background: linear-gradient(90deg, #8b5cf6 0%, #ec4899 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          margin-bottom: 10px;
        }

        .header .invoice-number {
          font-size: 18px;
          color: #8b5cf6;
          font-weight: 600;
        }

        .section-marker {
          display: inline-block;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%);
          margin-right: 8px;
        }

        .section-title {
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #8b5cf6;
          margin-bottom: 15px;
          display: flex;
          align-items: center;
        }

        .parties {
          display: flex;
          justify-content: space-between;
          margin-bottom: 50px;
          gap: 30px;
        }

        .party {
          flex: 1;
          padding: 25px;
          background: linear-gradient(135deg, #faf5ff 0%, #ffffff 100%);
          border-radius: 15px;
          border: 2px solid #f3e8ff;
        }

        .party-details {
          font-size: 14px;
        }

        .party-details div {
          margin-bottom: 8px;
        }

        .items-section {
          margin-bottom: 40px;
        }

        .item {
          padding: 20px;
          margin-bottom: 15px;
          background-color: #fafafa;
          border-radius: 12px;
          border-left: 4px solid #8b5cf6;
          transition: all 0.3s ease;
        }

        .item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .item-name {
          font-size: 16px;
          font-weight: 600;
          color: #374151;
        }

        .item-price {
          font-size: 18px;
          font-weight: 700;
          color: #8b5cf6;
        }

        .item-details {
          font-size: 13px;
          color: #6b7280;
        }

        .summary {
          background: linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%);
          padding: 30px;
          border-radius: 15px;
          color: white;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          font-size: 14px;
        }

        .summary-total {
          font-size: 28px;
          font-weight: 700;
          padding-top: 20px;
          margin-top: 20px;
          border-top: 2px solid rgba(255, 255, 255, 0.3);
        }

        .footer {
          margin-top: 50px;
          padding-top: 30px;
          border-top: 2px solid #f3e8ff;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .payment-info {
          font-size: 14px;
        }

        .payment-info div {
          margin-bottom: 8px;
        }

        .qr-code {
          padding: 10px;
          background: white;
          border-radius: 12px;
          border: 2px solid #f3e8ff;
        }

        .qr-code img {
          width: 90px;
          height: 90px;
        }

        .thank-you {
          text-align: center;
          margin-top: 30px;
          font-size: 16px;
          color: #ec4899;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>FAKTURA</h1>
          <div class="invoice-number">#${invoice.invoice_number}</div>
        </div>

        <div class="parties">
          <div class="party">
            <div class="section-title">
              <span class="section-marker"></span>
              OD
            </div>
            <div class="party-details">
              <div><strong>${userProfile?.company_name || ''}</strong></div>
              <div>${userProfile?.street || ''}</div>
              <div>${userProfile?.zip || ''} ${userProfile?.city || ''}</div>
            </div>
          </div>

          <div class="party">
            <div class="section-title">
              <span class="section-marker"></span>
              PRO
            </div>
            <div class="party-details">
              <div><strong>${invoice.client_name}</strong></div>
              ${(invoice.client_address || '').split('\n').map(line => `<div>${line}</div>`).join('')}
            </div>
          </div>
        </div>

        <div class="items-section">
          <div class="section-title">
            <span class="section-marker"></span>
            Položky
          </div>

          ${items.map(item => `
            <div class="item">
              <div class="item-header">
                <div class="item-name">✦ ${item.name}</div>
                <div class="item-price">${formatCurrency(item.total)}</div>
              </div>
              <div class="item-details">
                ${item.quantity} ${item.unit} × ${formatCurrency(item.unit_price)}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="summary">
          <div class="section-title" style="color: white;">
            <span class="section-marker" style="background: white;"></span>
            Celkem
          </div>
          <div class="summary-row summary-total">
            <div>K ÚHRADĚ</div>
            <div>${formatCurrency(invoice.total)}</div>
          </div>
        </div>

        <div class="footer">
          <div class="payment-info">
            <div><strong>Splatnost:</strong> ${formatDate(invoice.due_date)}</div>
            <div><strong>Účet:</strong> ${userProfile?.bank_account || ''}</div>
            ${invoice.variable_symbol ? `<div><strong>VS:</strong> ${invoice.variable_symbol}</div>` : ''}
          </div>

          ${qrCodeDataUrl ? `
            <div class="qr-code">
              <img src="${qrCodeDataUrl}" alt="QR platba" />
            </div>
          ` : ''}
        </div>

        <div class="thank-you">
          Děkuji za spolupráci! ♥
        </div>
      </div>
    </body>
    </html>
  `;
}
