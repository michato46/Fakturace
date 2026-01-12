import html2pdf from 'html2pdf.js';
import type { UserProfile } from '../types/database';
import { formatCurrency, formatDate } from './formatters';

interface ReceiptData {
  receiptNumber: string;
  issueDate: string;
  payerName: string;
  payerAddress: string | null;
  amount: number;
  amountWords: string;
  purpose: string;
  issuedBy: string | null;
}

function createReceiptHTML(
  receipt: ReceiptData,
  profile: UserProfile
): HTMLElement {
  const element = document.createElement('div');
  element.style.fontFamily = 'Arial, sans-serif';
  element.style.padding = '20mm';
  element.style.maxWidth = '148mm';
  element.style.minHeight = '210mm';
  element.style.backgroundColor = 'white';

  element.innerHTML = `
    <div style="text-align: center; margin-bottom: 20px;">
      <h1 style="font-size: 18px; font-weight: bold; margin: 0 0 8px 0; letter-spacing: 0.5px;">
        PŘÍJMOVÝ POKLADNÍ DOKLAD
      </h1>
      <p style="font-size: 14px; color: #666; margin: 0;">
        č. ${receipt.receiptNumber}
      </p>
    </div>

    <div style="border-top: 1px solid #ccc; padding-top: 15px; margin-bottom: 15px;">
      <p style="margin: 0 0 8px 0;">
        <strong>Datum:</strong> ${formatDate(receipt.issueDate)}
      </p>
    </div>

    <div style="margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-weight: bold;">Přijato od:</p>
      <p style="margin: 0 0 4px 0;">${receipt.payerName}</p>
      ${receipt.payerAddress ? `<p style="margin: 0; color: #666; white-space: pre-line;">${receipt.payerAddress}</p>` : ''}
    </div>

    <div style="border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; padding: 15px 0; margin: 20px 0;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
        <span style="font-size: 16px; font-weight: bold;">ČÁSTKA:</span>
        <span style="font-size: 16px; font-weight: bold;">${formatCurrency(receipt.amount)}</span>
      </div>
      <p style="margin: 5px 0 0 0; font-size: 11px;">
        <strong>Slovy:</strong> ${receipt.amountWords}
      </p>
    </div>

    <div style="border-bottom: 1px solid #ccc; padding-bottom: 15px; margin-bottom: 20px;">
      <p style="margin: 0 0 8px 0; font-weight: bold;">Účel platby:</p>
      <p style="margin: 0; white-space: pre-line;">${receipt.purpose}</p>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
      <div>
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: bold;">Příjemce:</p>
        ${profile.company_name ? `<p style="margin: 0 0 4px 0; font-size: 11px;">${profile.company_name}</p>` : ''}
        ${profile.ico ? `<p style="margin: 0 0 4px 0; font-size: 11px;">IČO: ${profile.ico}</p>` : ''}
        ${profile.dic ? `<p style="margin: 0 0 4px 0; font-size: 11px;">DIČ: ${profile.dic}</p>` : ''}
        ${profile.address ? `<p style="margin: 0; font-size: 11px; color: #666;">${profile.address}</p>` : ''}
      </div>
      <div>
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: bold;">Přijal:</p>
        ${receipt.issuedBy ? `<p style="margin: 0 0 15px 0; font-size: 11px;">${receipt.issuedBy}</p>` : '<p style="margin: 0 0 15px 0; font-size: 11px;">&nbsp;</p>'}
        <div style="border-top: 1px solid #999; padding-top: 2px;">
          <p style="margin: 0; font-size: 9px; color: #999;">&nbsp;</p>
        </div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 30px;">
      <div>
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: bold;">Podpis a razítko:</p>
        <div style="border-top: 1px solid #999; padding-top: 2px; margin-top: 15px;">
          <p style="margin: 0; font-size: 9px; color: #999;">&nbsp;</p>
        </div>
      </div>
      <div>
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: bold;">Podpis:</p>
        <div style="border-top: 1px solid #999; padding-top: 2px; margin-top: 15px;">
          <p style="margin: 0; font-size: 9px; color: #999;">&nbsp;</p>
        </div>
      </div>
    </div>

    <div style="position: absolute; bottom: 15mm; left: 0; right: 0; text-align: center;">
      <p style="margin: 0; font-size: 9px; color: #999; font-style: italic;">
        Tento doklad byl vygenerován elektronicky a je platný bez podpisu a razítka.
      </p>
    </div>
  `;

  return element;
}

export async function generateReceiptPDFDataUrl(
  receipt: ReceiptData,
  profile: UserProfile
): Promise<string> {
  const element = createReceiptHTML(receipt, profile);

  const options = {
    margin: 0,
    filename: `prijmovy-doklad-${receipt.receiptNumber}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      letterRendering: true,
      logging: false
    },
    jsPDF: { unit: 'mm', format: 'a5', orientation: 'portrait' }
  };

  const pdfBlob = await html2pdf().set(options).from(element).outputPdf('blob');
  return URL.createObjectURL(pdfBlob);
}

export function generateReceiptPDF(
  receipt: ReceiptData,
  profile: UserProfile
): void {
  const element = createReceiptHTML(receipt, profile);

  const options = {
    margin: 0,
    filename: `prijmovy-doklad-${receipt.receiptNumber}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      letterRendering: true,
      logging: false
    },
    jsPDF: { unit: 'mm', format: 'a5', orientation: 'portrait' }
  };

  html2pdf().set(options).from(element).save();
}
