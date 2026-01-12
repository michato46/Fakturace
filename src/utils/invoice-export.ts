import * as XLSX from 'xlsx';
import type { Invoice } from '../types/database';
import { formatDate, formatCurrency } from './formatters';

const statusLabels = {
  draft: 'Koncept',
  sent: 'Odesláno',
  paid: 'Zaplaceno',
  overdue: 'Po splatnosti',
};

export interface ExportData {
  'Číslo faktury': string;
  'Datum vystavení': string;
  'Datum splatnosti': string;
  'Odběratel': string;
  'IČO': string;
  'Celková částka': string;
  'Měna': string;
  'Stav': string;
  'Datum úhrady': string;
}

export function prepareExportData(invoices: Invoice[]): ExportData[] {
  return invoices.map((invoice) => ({
    'Číslo faktury': invoice.invoice_number,
    'Datum vystavení': formatDate(invoice.issue_date),
    'Datum splatnosti': formatDate(invoice.due_date),
    'Odběratel': invoice.client_name,
    'IČO': invoice.client_ico || '',
    'Celková částka': formatCurrency(invoice.total),
    'Měna': 'CZK',
    'Stav': statusLabels[invoice.status],
    'Datum úhrady': invoice.status === 'paid' && invoice.due_date ? formatDate(invoice.due_date) : '',
  }));
}

export function exportToCSV(invoices: Invoice[]): void {
  const data = prepareExportData(invoices);

  if (data.length === 0) {
    alert('Nejsou žádné faktury k exportu');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(';'),
    ...data.map((row) => headers.map((header) => {
      const value = row[header as keyof ExportData];
      return `"${value}"`;
    }).join(';'))
  ].join('\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  const today = new Date().toISOString().split('T')[0];

  link.setAttribute('href', url);
  link.setAttribute('download', `faktury_export_${today}.csv`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportToExcel(invoices: Invoice[]): void {
  const data = prepareExportData(invoices);

  if (data.length === 0) {
    alert('Nejsou žádné faktury k exportu');
    return;
  }

  const worksheet = XLSX.utils.json_to_sheet(data);

  const columnWidths = [
    { wch: 15 },
    { wch: 12 },
    { wch: 12 },
    { wch: 30 },
    { wch: 12 },
    { wch: 15 },
    { wch: 8 },
    { wch: 12 },
    { wch: 12 },
  ];
  worksheet['!cols'] = columnWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Faktury');

  const today = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `faktury_export_${today}.xlsx`);
}
