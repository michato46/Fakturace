import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

const paymentMethodLabels: Record<string, string> = {
  bank_transfer: 'Bankovní převod',
  cash: 'Hotovost',
  card: 'Karta',
};

export function generateModernHTML(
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
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          padding: 60px;
          color: #1a1a1a;
          line-height: 1.8;
          background-color: #fff;
        }

        .accent-bar {
          width: 6px;
          height: 80px;
          background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%);
          margin-bottom: 10px;
        }

        .header {
          margin-bottom: 60px;
        }

        .header h1 {
          font-size: 48px;
          font-weight: 300;
          letter-spacing: -1px;
          margin-bottom: 5px;
        }

        .header .invoice-number {
          font-size: 24px;
          color: #666;
          font-weight: 300;
        }

        .divider {
          height: 1px;
          background: linear-gradient(90deg, #3b82f6 0%, transparent 100%);
          margin: 40px 0;
        }

        .parties {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 60px;
          margin-bottom: 60px;
        }

        .party h3 {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: #999;
          margin-bottom: 15px;
          font-weight: 600;
        }

        .party-name {
          font-size: 20px;
          font-weight: 600;
          margin-bottom: 10px;
          color: #1a1a1a;
        }

        .party-details {
          color: #666;
          font-size: 14px;
          line-height: 1.8;
        }

        .party-details div {
          margin-bottom: 3px;
        }

        .section-title {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: #999;
          margin-bottom: 20px;
          font-weight: 600;
        }

        .items {
          margin-bottom: 60px;
        }

        .item {
          padding: 20px 0;
          border-bottom: 1px solid #f0f0f0;
        }

        .item:last-child {
          border-bottom: none;
        }

        .item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .item-name {
          font-size: 18px;
          font-weight: 500;
          color: #1a1a1a;
        }

        .item-total {
          font-size: 20px;
          font-weight: 600;
          color: #1a1a1a;
        }

        .item-details {
          color: #666;
          font-size: 14px;
        }

        .summary {
          max-width: 400px;
          margin-left: auto;
          margin-bottom: 60px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 12px 0;
          font-size: 15px;
          color: #666;
        }

        .summary-row.total {
          padding-top: 20px;
          margin-top: 20px;
          font-size: 32px;
          font-weight: 600;
          color: #1a1a1a;
          position: relative;
        }

        .summary-row.total::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, #3b82f6 0%, transparent 100%);
        }

        .payment-section {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 30px;
          background-color: #f9fafb;
          border-radius: 8px;
          margin-bottom: 60px;
        }

        .payment-info {
          flex: 1;
        }

        .payment-info h3 {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: #999;
          margin-bottom: 15px;
          font-weight: 600;
        }

        .payment-info div {
          margin-bottom: 8px;
          color: #666;
          font-size: 14px;
        }

        .payment-meta {
          display: grid;
          grid-template-columns: auto auto;
          gap: 30px;
          margin-top: 15px;
        }

        .payment-meta-item {
          display: flex;
          flex-direction: column;
        }

        .payment-meta-label {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #999;
          margin-bottom: 5px;
        }

        .payment-meta-value {
          font-size: 14px;
          color: #1a1a1a;
          font-weight: 500;
        }

        .qr-code {
          text-align: center;
          margin-left: 30px;
        }

        .qr-code img {
          width: 120px;
          height: 120px;
          display: block;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .qr-code p {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-top: 8px;
          color: #999;
        }

        .footer {
          text-align: center;
          color: #999;
          font-size: 12px;
        }

        @media print {
          body {
            padding: 40px;
          }

          @page {
            margin: 20mm;
          }
        }
      </style>
    </head>
    <body>
      <div class="accent-bar"></div>

      <div class="header">
        ${logoUrl ? `<div style="text-align: center; margin-bottom: 20px;"><img src="${logoUrl}" alt="Logo" style="max-height: 60px; max-width: 200px; object-fit: contain;" /></div>` : ''}
        <h1 style="${invoice.is_credit_note ? 'color: #ea580c;' : invoice.document_type === 'Zálohová faktura' ? 'color: #9333ea;' : ''}">${invoice.is_credit_note ? 'DOBROPIS' : invoice.document_type === 'Zálohová faktura' ? 'ZÁLOHOVÁ FAKTURA' : 'FAKTURA'}</h1>
        <div class="invoice-number">#${invoice.invoice_number}</div>
        ${invoice.is_credit_note && invoice.credit_note_reason ? `<div style="font-size: 14px; color: #666; margin-top: 10px; text-align: center;">Důvod: ${invoice.credit_note_reason}</div>` : ''}
      </div>

      <div class="divider"></div>

      <div class="parties">
        <div class="party">
          <h3>OD</h3>
          <div class="party-name">${userProfile?.company_name || 'Vaše společnost'}</div>
          <div class="party-details">
            ${userProfile?.address ? `<div>${userProfile.address.replace(/\n/g, '<br>')}</div>` : ''}
            ${userProfile?.ico ? `<div>IČ ${userProfile.ico}</div>` : ''}
            ${userProfile?.dic ? `<div>DIČ ${userProfile.dic}</div>` : ''}
            ${userProfile?.email ? `<div>${userProfile.email}</div>` : ''}
          </div>
        </div>

        <div class="party">
          <h3>PRO</h3>
          <div class="party-name">${invoice.client_name}</div>
          <div class="party-details">
            ${invoice.client_address ? `<div>${invoice.client_address.replace(/\n/g, '<br>')}</div>` : ''}
            ${invoice.client_ico ? `<div>IČ ${invoice.client_ico}</div>` : ''}
            ${invoice.client_dic ? `<div>DIČ ${invoice.client_dic}</div>` : ''}
            ${invoice.client_email ? `<div>${invoice.client_email}</div>` : ''}
          </div>
        </div>
      </div>

      <div class="divider"></div>

      <div class="items">
        <h3 class="section-title">Položky</h3>
        ${items.map(item => `
          <div class="item">
            <div class="item-header">
              <div class="item-name">${item.name}</div>
              <div class="item-total">${formatCurrency(item.total)}</div>
            </div>
            <div class="item-details">
              ${item.quantity} ${item.unit} × ${formatCurrency(item.unit_price)} (DPH ${item.vat_rate}%)
            </div>
          </div>
        `).join('')}
      </div>

      <div class="divider"></div>

      <div class="summary">
        <div class="summary-row">
          <span>Základ</span>
          <span><strong>${formatCurrency(invoice.subtotal)}</strong></span>
        </div>
        ${invoice.vat_12 > 0 ? `
          <div class="summary-row">
            <span>DPH 12%</span>
            <span><strong>${formatCurrency(invoice.vat_12)}</strong></span>
          </div>
        ` : ''}
        ${invoice.vat_21 > 0 ? `
          <div class="summary-row">
            <span>DPH 21%</span>
            <span><strong>${formatCurrency(invoice.vat_21)}</strong></span>
          </div>
        ` : ''}
        <div class="summary-row total">
          <span>CELKEM</span>
          <span>${formatCurrency(invoice.total)}</span>
        </div>
      </div>

      <div class="payment-section">
        <div class="payment-info">
          <h3>Platba</h3>
          ${userProfile?.bank_account ? `<div><strong>Účet:</strong> ${userProfile.bank_account}</div>` : ''}
          ${userProfile?.iban ? `<div><strong>IBAN:</strong> ${userProfile.iban}</div>` : ''}
          ${invoice.variable_symbol ? `<div><strong>VS:</strong> ${invoice.variable_symbol}</div>` : ''}

          <div class="payment-meta">
            <div class="payment-meta-item">
              <div class="payment-meta-label">Splatnost</div>
              <div class="payment-meta-value">${formatDate(invoice.due_date)}</div>
            </div>
            <div class="payment-meta-item">
              <div class="payment-meta-label">Forma úhrady</div>
              <div class="payment-meta-value">${paymentMethodLabels[invoice.payment_method] || invoice.payment_method}</div>
            </div>
          </div>
        </div>
        ${qrCodeDataUrl ? `
          <div class="qr-code">
            <img src="${qrCodeDataUrl}" alt="QR Platba">
            <p>QR Platba</p>
          </div>
        ` : ''}
      </div>

      <div class="footer">
        ${signatureUrl ? `<div style="margin-bottom: 20px; text-align: center;"><img src="${signatureUrl}" alt="Podpis" style="max-height: 80px; max-width: 200px; object-fit: contain;" /></div>` : ''}
        <p>Strana 1/1</p>
      </div>
    </body>
    </html>
  `;
}
