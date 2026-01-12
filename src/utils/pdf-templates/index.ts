import type { Invoice, InvoiceItem, UserProfile } from '../../types/database';
import type { TemplateType } from './template-config';

export { generateClassicHTML } from './classic';
export { generateProfessionalHTML } from './professional';
export { generateModernHTML } from './modern';
export { generateMinimalHTML } from './minimal';
export { generateElegantHTML } from './elegant';
export { generateCorporateHTML } from './corporate';
export { generateCreativeHTML } from './creative';
export { generateBoldHTML } from './bold';
export { generateSimpleHTML } from './simple';

import { generateClassicHTML } from './classic';
import { generateProfessionalHTML } from './professional';
import { generateModernHTML } from './modern';
import { generateMinimalHTML } from './minimal';
import { generateElegantHTML } from './elegant';
import { generateCorporateHTML } from './corporate';
import { generateCreativeHTML } from './creative';
import { generateBoldHTML } from './bold';
import { generateSimpleHTML } from './simple';

export function generateInvoiceHTML(
  invoice: Invoice,
  items: InvoiceItem[],
  userProfile: UserProfile | null,
  qrCodeDataUrl: string,
  templateType: TemplateType = 'classic',
  logoUrl: string = '',
  signatureUrl: string = ''
): string {
  switch (templateType) {
    case 'professional':
      return generateProfessionalHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'modern':
      return generateModernHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'minimal':
      return generateMinimalHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'elegant':
      return generateElegantHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'corporate':
      return generateCorporateHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'creative':
      return generateCreativeHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'bold':
      return generateBoldHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'simple':
      return generateSimpleHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
    case 'classic':
    default:
      return generateClassicHTML(invoice, items, userProfile, qrCodeDataUrl, logoUrl, signatureUrl);
  }
}
