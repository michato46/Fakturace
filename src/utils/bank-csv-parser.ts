export interface ParsedTransaction {
  transaction_date: string;
  amount: number;
  currency: string;
  counter_account: string;
  counter_name: string;
  variable_symbol: string;
  constant_symbol: string;
  specific_symbol: string;
  message: string;
  raw_data: Record<string, string>;
}

export type BankFormat = 'fio' | 'kb' | 'csob' | 'raiffeisenbank' | 'auto';

interface BankFormatConfig {
  delimiter: string;
  encoding: string;
  skipRows: number;
  columnMapping: {
    date: string;
    amount: string;
    currency?: string;
    counterAccount: string;
    counterName: string;
    variableSymbol: string;
    constantSymbol?: string;
    specificSymbol?: string;
    message: string;
  };
  dateFormat: string;
}

const bankFormats: Record<string, BankFormatConfig> = {
  fio: {
    delimiter: ';',
    encoding: 'windows-1250',
    skipRows: 1,
    columnMapping: {
      date: 'Datum',
      amount: 'Objem',
      currency: 'Měna',
      counterAccount: 'Protiúčet',
      counterName: 'Název protiúčtu',
      variableSymbol: 'VS',
      constantSymbol: 'KS',
      specificSymbol: 'SS',
      message: 'Zpráva pro příjemce',
    },
    dateFormat: 'DD.MM.YYYY',
  },
  kb: {
    delimiter: ';',
    encoding: 'windows-1250',
    skipRows: 0,
    columnMapping: {
      date: 'Datum splatnosti',
      amount: 'Částka',
      currency: 'Měna',
      counterAccount: 'Číslo protiúčtu',
      counterName: 'Název protiúčtu',
      variableSymbol: 'Variabilní symbol',
      constantSymbol: 'Konstantní symbol',
      specificSymbol: 'Specifický symbol',
      message: 'Popis',
    },
    dateFormat: 'DD.MM.YYYY',
  },
  csob: {
    delimiter: ';',
    encoding: 'windows-1250',
    skipRows: 0,
    columnMapping: {
      date: 'Datum provedení',
      amount: 'Částka',
      currency: 'Měna',
      counterAccount: 'Protiúčet',
      counterName: 'Název protistrany',
      variableSymbol: 'VS',
      constantSymbol: 'KS',
      specificSymbol: 'SS',
      message: 'Poznámka',
    },
    dateFormat: 'DD.MM.YYYY',
  },
  raiffeisenbank: {
    delimiter: ';',
    encoding: 'windows-1250',
    skipRows: 1,
    columnMapping: {
      date: 'Datum zaúčtování',
      amount: 'Částka',
      currency: 'Měna',
      counterAccount: 'Protiúčet',
      counterName: 'Název protiúčtu',
      variableSymbol: 'VS',
      constantSymbol: 'KS',
      specificSymbol: 'SS',
      message: 'Zpráva',
    },
    dateFormat: 'DD.MM.YYYY',
  },
};

function parseCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  result.push(current.trim());
  return result;
}

function parseDate(dateStr: string, format: string): string {
  if (!dateStr) return '';

  const parts = dateStr.split('.');
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }

  return dateStr;
}

function parseAmount(amountStr: string): number {
  if (!amountStr) return 0;

  let cleaned = amountStr.replace(/\s/g, '');
  cleaned = cleaned.replace(/,/g, '.');

  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.round(parsed * 100);
}

function detectBankFormat(csvContent: string): BankFormat {
  const lines = csvContent.split('\n').slice(0, 3);
  const headerLine = lines.find(line => line.trim().length > 0) || '';

  if (headerLine.includes('Datum;Objem;Měna') || headerLine.includes('Protiúčet')) {
    return 'fio';
  }

  if (headerLine.includes('Datum splatnosti') || headerLine.includes('Číslo protiúčtu')) {
    return 'kb';
  }

  if (headerLine.includes('Datum provedení') || headerLine.includes('Název protistrany')) {
    return 'csob';
  }

  if (headerLine.includes('Datum zaúčtování')) {
    return 'raiffeisenbank';
  }

  return 'fio';
}

export function parseCSV(csvContent: string, format: BankFormat = 'auto'): ParsedTransaction[] {
  const detectedFormat = format === 'auto' ? detectBankFormat(csvContent) : format;
  const config = bankFormats[detectedFormat];

  if (!config) {
    throw new Error(`Unknown bank format: ${detectedFormat}`);
  }

  const lines = csvContent.split('\n').filter(line => line.trim().length > 0);
  const headerLine = lines[config.skipRows] || lines[0];
  const headers = parseCSVLine(headerLine, config.delimiter);

  const transactions: ParsedTransaction[] = [];

  for (let i = config.skipRows + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    const values = parseCSVLine(line, config.delimiter);
    const row: Record<string, string> = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });

    const dateColumn = config.columnMapping.date;
    const amountColumn = config.columnMapping.amount;

    if (!row[dateColumn] || !row[amountColumn]) {
      continue;
    }

    const transaction: ParsedTransaction = {
      transaction_date: parseDate(row[dateColumn], config.dateFormat),
      amount: parseAmount(row[amountColumn]),
      currency: row[config.columnMapping.currency || ''] || 'CZK',
      counter_account: row[config.columnMapping.counterAccount] || '',
      counter_name: row[config.columnMapping.counterName] || '',
      variable_symbol: row[config.columnMapping.variableSymbol] || '',
      constant_symbol: row[config.columnMapping.constantSymbol || ''] || '',
      specific_symbol: row[config.columnMapping.specificSymbol || ''] || '',
      message: row[config.columnMapping.message] || '',
      raw_data: row,
    };

    transactions.push(transaction);
  }

  return transactions;
}

export function getSupportedFormats(): Array<{ value: BankFormat; label: string }> {
  return [
    { value: 'auto', label: 'Automatická detekce' },
    { value: 'fio', label: 'Fio banka' },
    { value: 'kb', label: 'Komerční banka' },
    { value: 'csob', label: 'ČSOB' },
    { value: 'raiffeisenbank', label: 'Raiffeisenbank' },
  ];
}
