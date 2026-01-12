export function amountToWords(amountInCents: number): string {
  const amount = amountInCents / 100;
  const koruny = Math.floor(amount);
  const halere = Math.round((amount - koruny) * 100);

  if (koruny === 0) {
    return `nula korun ${halere.toString().padStart(2, '0')}/100`;
  }

  const words = numberToWords(koruny);
  return `${words} ${getKorunyForm(koruny)} ${halere.toString().padStart(2, '0')}/100`;
}

function getKorunyForm(num: number): string {
  if (num === 1) return 'koruna';
  if (num >= 2 && num <= 4) return 'koruny';
  return 'korun';
}

function numberToWords(num: number): string {
  if (num === 0) return 'nula';

  const units = ['', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'];
  const teens = ['deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct'];
  const tens = ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát'];
  const hundreds = ['', 'sto', 'dvěstě', 'třista', 'čtyřista', 'pětset', 'šestset', 'sedmset', 'osmset', 'devětset'];

  const millions = Math.floor(num / 1000000);
  const thousands = Math.floor((num % 1000000) / 1000);
  const remainder = num % 1000;

  let result = '';

  if (millions > 0) {
    result += convertHundreds(millions, units, teens, tens, hundreds);
    if (millions === 1) {
      result += ' milion';
    } else if (millions >= 2 && millions <= 4) {
      result += ' miliony';
    } else {
      result += ' milionů';
    }
  }

  if (thousands > 0) {
    if (result) result += ' ';
    result += convertHundreds(thousands, units, teens, tens, hundreds);
    if (thousands === 1) {
      result += ' tisíc';
    } else if (thousands >= 2 && thousands <= 4) {
      result += ' tisíce';
    } else {
      result += ' tisíc';
    }
  }

  if (remainder > 0) {
    if (result) result += ' ';
    result += convertHundreds(remainder, units, teens, tens, hundreds);
  }

  return result.trim();
}

function convertHundreds(
  num: number,
  units: string[],
  teens: string[],
  tens: string[],
  hundreds: string[]
): string {
  let result = '';

  const h = Math.floor(num / 100);
  const t = Math.floor((num % 100) / 10);
  const u = num % 10;

  if (h > 0) {
    result += hundreds[h];
  }

  if (t === 1) {
    if (result) result += ' ';
    result += teens[u];
  } else {
    if (t > 0) {
      if (result) result += ' ';
      result += tens[t];
    }
    if (u > 0) {
      if (result) result += ' ';
      result += units[u];
    }
  }

  return result;
}

export function generateReceiptNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `PD-${year}${month}${day}-${random}`;
}
