export function formatCurrency(amountInCents: number): string {
  const amount = amountInCents / 100;

  if (typeof Intl !== 'undefined' && Intl.NumberFormat) {
    return new Intl.NumberFormat('cs-CZ', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount) + ' Kč';
  }

  return amount.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč';
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);

  if (typeof Intl !== 'undefined' && Intl.DateFormat) {
    return new Intl.DateFormat('cs-CZ').format(date);
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

export function generateInvoiceNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `${year}${month}${day}-${random}`;
}

export function validateICO(ico: string): boolean {
  const cleaned = ico.replace(/\s/g, '');
  return /^\d{8}$/.test(cleaned);
}

export function validateDIC(dic: string): boolean {
  const cleaned = dic.replace(/\s/g, '');
  return /^CZ\d{8,10}$/.test(cleaned);
}

export function formatDateForInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateZIP(zip: string): boolean {
  const cleaned = zip.replace(/\s/g, '');
  return /^\d{5}$/.test(cleaned);
}

export function formatZIP(zip: string): string {
  const cleaned = zip.replace(/\s/g, '');
  if (cleaned.length === 5) {
    return `${cleaned.substring(0, 3)} ${cleaned.substring(3)}`;
  }
  return zip;
}

export function validatePhone(phone: string): boolean {
  const cleaned = phone.replace(/\s/g, '');
  return /^(\+420)?[0-9]{9}$/.test(cleaned);
}

export function formatAresAddress(street: string, city: string, zip: string): string {
  const parts: string[] = [];
  if (street) parts.push(street);
  if (city || zip) {
    parts.push([zip, city].filter(Boolean).join(' '));
  }
  return parts.join('\n');
}
