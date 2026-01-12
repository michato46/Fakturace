import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import { formatCurrency, formatDate } from '../formatters';

const paymentMethodLabels: Record<string, string> = {
  bank_transfer: 'Bankovní převod',
  cash: 'Hotovost',
  card: 'Karta',
};

export function generateProfessionalHTML(
  invoice: Invoice,
  items: InvoiceItem[],
  userProfile: UserProfile | null,
  qrCodeDataUrl: string,
  logoUrl: string = '',
  signatureUrl: string = ''
): string {
  const vat12Base = invoice.vat_12 > 0 ? Math.round(invoice.vat_12 / 0.12) : 0;
  const vat21Base = invoice.vat_21 > 0 ? Math.round(invoice.vat_21 / 0.21) : 0;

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
          padding: 0;
          color: #333;
          line-height: 1.5;
          font-size: 11pt;
        }

        .blue-header {
          background-color: #1e3a5f;
          color: white;
          padding: 30px 40px;
          margin-bottom: 30px;
        }

        .blue-header h1 {
          font-size: 28px;
          margin-bottom: 5px;
        }

        .blue-header .company {
          font-size: 20px;
          font-weight: 600;
        }

        .blue-header .invoice-number {
          font-size: 16px;
          margin-top: 5px;
        }

        .content {
          padding: 0 40px 40px 40px;
        }

        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
          margin-bottom: 30px;
        }

        .info-section h3 {
          font-size: 12px;
          text-transform: uppercase;
          color: #666;
          margin-bottom: 10px;
          font-weight: 600;
        }

        .info-section div {
          margin-bottom: 4px;
          font-size: 10pt;
        }

        .info-section .strong {
          font-weight: 600;
        }

        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
          font-size: 10pt;
        }

        .items-table th {
          background-color: #1e3a5f;
          color: white;
          padding: 10px 8px;
          text-align: left;
          font-weight: 600;
          font-size: 9pt;
        }

        .items-table td {
          padding: 10px 8px;
          border-bottom: 1px solid #ddd;
        }

        .items-table th:first-child,
        .items-table td:first-child {
          width: 50px;
        }

        .items-table th:nth-child(3),
        .items-table td:nth-child(3),
        .items-table th:nth-child(4),
        .items-table td:nth-child(4),
        .items-table th:nth-child(5),
        .items-table td:nth-child(5),
        .items-table th:nth-child(6),
        .items-table td:nth-child(6) {
          text-align: right;
        }

        .summary-section {
          display: flex;
          justify-content: space-between;
          gap: 40px;
          margin-bottom: 30px;
        }

        .vat-recap {
          flex: 1;
        }

        .vat-recap h3 {
          font-size: 12px;
          text-transform: uppercase;
          color: #666;
          margin-bottom: 10px;
        }

        .vat-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10pt;
        }

        .vat-table th,
        .vat-table td {
          padding: 8px;
          text-align: right;
          border: 1px solid #ddd;
        }

        .vat-table th {
          background-color: #f5f5f5;
          font-weight: 600;
        }

        .vat-table th:first-child,
        .vat-table td:first-child {
          text-align: center;
        }

        .total-box {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }

        .total-amount {
          background-color: #1e3a5f;
          color: white;
          padding: 20px;
          text-align: center;
        }

        .total-amount .label {
          font-size: 12px;
          text-transform: uppercase;
          margin-bottom: 5px;
        }

        .total-amount .amount {
          font-size: 28px;
          font-weight: bold;
        }

        .qr-section {
          display: flex;
          justify-content: center;
          align-items: center;
          margin-top: 20px;
        }

        .qr-code {
          text-align: center;
        }

        .qr-code img {
          width: 120px;
          height: 120px;
          display: block;
        }

        .qr-code p {
          font-size: 10px;
          margin-top: 5px;
          color: #666;
        }

        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 2px solid #1e3a5f;
          font-size: 9pt;
          color: #666;
          text-align: center;
        }

        @media print {
          @page {
            margin: 0;
          }

          body {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="blue-header">
        ${logoUrl ? `<div style="text-align: center; margin-bottom: 15px;"><img src="${logoUrl}" alt="Logo" style="max-height: 50px; max-width: 200px; object-fit: contain;" /></div>` : ''}
        <div class="company">${userProfile?.company_name || 'Vaše společnost'}</div>
        <h1 style="${invoice.is_credit_note ? 'color: #ea580c;' : invoice.document_type === 'Zálohová faktura' ? 'color: #9333ea;' : ''}">${invoice.is_credit_note ? 'Dobropis - Opravný daňový doklad' : invoice.document_type === 'Zálohová faktura' ? 'Zálohová faktura - Zálohový daňový doklad' : 'Faktura - Daňový doklad'}</h1>
        <div class="invoice-number">č. ${invoice.invoice_number}</div>
        ${invoice.is_credit_note && invoice.credit_note_reason ? `<div style="font-size: 14px; color: #666; margin-top: 10px; text-align: center;">Důvod: ${invoice.credit_note_reason}</div>` : ''}
      </div>

      <div class="content">
        <div class="info-grid">
          <div class="info-section">
            <h3>Dodavatel</h3>
            <div class="strong">${userProfile?.company_name || ''}</div>
            ${userProfile?.address ? `<div>${userProfile.address.replace(/\n/g, '<br>')}</div>` : ''}
            <div style="margin-top: 8px;">
              ${userProfile?.ico ? `<div>IČ: ${userProfile.ico}</div>` : ''}
              ${userProfile?.dic ? `<div>DIČ: ${userProfile.dic}</div>` : ''}
              ${userProfile?.email ? `<div>E-mail: ${userProfile.email}</div>` : ''}
            </div>
            ${userProfile?.bank_account || userProfile?.iban ? `
              <div style="margin-top: 8px;">
                ${userProfile?.bank_account ? `<div>Účet: ${userProfile.bank_account}</div>` : ''}
                ${userProfile?.iban ? `<div>IBAN: ${userProfile.iban}</div>` : ''}
              </div>
            ` : ''}
          </div>

          <div>
            <div class="info-section">
              <h3>Údaje o faktuře</h3>
              <div><strong>Variabilní symbol:</strong> ${invoice.variable_symbol || '-'}</div>
              <div><strong>Datum vystavení:</strong> ${formatDate(invoice.issue_date)}</div>
              <div><strong>Datum splatnosti:</strong> ${formatDate(invoice.due_date)}</div>
              <div><strong>Forma úhrady:</strong> ${paymentMethodLabels[invoice.payment_method] || invoice.payment_method}</div>
            </div>

            <div class="info-section" style="margin-top: 20px;">
              <h3>Odběratel</h3>
              <div class="strong">${invoice.client_name}</div>
              ${invoice.client_address ? `<div>${invoice.client_address.replace(/\n/g, '<br>')}</div>` : ''}
              <div style="margin-top: 8px;">
                ${invoice.client_ico ? `<div>IČ: ${invoice.client_ico}</div>` : ''}
                ${invoice.client_dic ? `<div>DIČ: ${invoice.client_dic}</div>` : ''}
                ${invoice.client_email ? `<div>E-mail: ${invoice.client_email}</div>` : ''}
              </div>
            </div>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Kód</th>
              <th>Položka</th>
              <th>Množství</th>
              <th>J.cena</th>
              <th>DPH</th>
              <th>Celkem</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, index) => `
              <tr>
                <td>${String(index + 1).padStart(3, '0')}</td>
                <td>${item.name}</td>
                <td style="text-align: right;">${item.quantity} ${item.unit}</td>
                <td>${formatCurrency(item.unit_price)}</td>
                <td>${item.vat_rate}%</td>
                <td><strong>${formatCurrency(item.total)}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="text-align: right; font-size: 14pt; font-weight: 600; margin-bottom: 20px;">
          Celkem Kč ${formatCurrency(invoice.total)}
        </div>

        <div class="summary-section">
          <div class="vat-recap">
            <h3>Rekapitulace DPH</h3>
            <table class="vat-table">
              <thead>
                <tr>
                  <th>DPH%</th>
                  <th>Základ</th>
                  <th>DPH</th>
                </tr>
              </thead>
              <tbody>
                ${invoice.vat_12 > 0 ? `
                  <tr>
                    <td>12%</td>
                    <td>${formatCurrency(vat12Base)}</td>
                    <td>${formatCurrency(invoice.vat_12)}</td>
                  </tr>
                ` : ''}
                ${invoice.vat_21 > 0 ? `
                  <tr>
                    <td>21%</td>
                    <td>${formatCurrency(vat21Base)}</td>
                    <td>${formatCurrency(invoice.vat_21)}</td>
                  </tr>
                ` : ''}
                <tr style="font-weight: 600;">
                  <td>Celkem</td>
                  <td>${formatCurrency(invoice.subtotal)}</td>
                  <td>${formatCurrency(invoice.vat_12 + invoice.vat_21)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="total-box">
            <div class="total-amount">
              <div class="label">Celkem k úhradě</div>
              <div class="amount">${formatCurrency(invoice.total)}</div>
            </div>
            ${qrCodeDataUrl ? `
              <div class="qr-section">
                <div class="qr-code">
                  <img src="${qrCodeDataUrl}" alt="QR Platba">
                  <p>QR platba - CZK</p>
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="footer">
          ${signatureUrl ? `<div style="margin-bottom: 20px; text-align: center;"><img src="${signatureUrl}" alt="Podpis" style="max-height: 80px; max-width: 200px; object-fit: contain;" /></div>` : ''}
          <p>Vystavil: ${userProfile?.company_name || 'Systém'}</p>
          <p style="margin-top: 10px;">Strana 1/1</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
