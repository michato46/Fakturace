import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Invoice, UserProfile } from '../types/database';
import { formatCurrency, formatDate } from './formatters';

interface MonthlyData {
  month: number;
  amount: number;
  count: number;
}

interface ClientData {
  name: string;
  invoiceCount: number;
  totalAmount: number;
}

interface QuarterlyVAT {
  quarter: number;
  base: number;
  vat: number;
}

interface AnnualStats {
  year: number;
  totalAmount: number;
  invoiceCount: number;
  averageInvoice: number;
  paidAmount: number;
  unpaidAmount: number;
  paymentRate: number;
  totalVAT: number;
  bestMonth: { month: number; amount: number };
  worstMonth: { month: number; amount: number };
  clientCount: number;
  newClientCount: number;
  monthlyData: MonthlyData[];
  topClients: ClientData[];
  quarterlyVAT: QuarterlyVAT[];
}

const MONTH_NAMES = [
  'leden', 'únor', 'březen', 'duben', 'květen', 'červen',
  'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'
];

function calculateAnnualStats(invoices: Invoice[], year: number): AnnualStats {
  const totalAmount = invoices.reduce((sum, inv) => sum + inv.total, 0);
  const invoiceCount = invoices.length;
  const averageInvoice = invoiceCount > 0 ? totalAmount / invoiceCount : 0;
  const paidAmount = invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.total, 0);
  const unpaidAmount = totalAmount - paidAmount;
  const paymentRate = totalAmount > 0 ? (paidAmount / totalAmount) * 100 : 0;
  const totalVAT = invoices.reduce((sum, inv) => sum + inv.vat_12 + inv.vat_21, 0);

  const monthlyData: MonthlyData[] = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    amount: 0,
    count: 0,
  }));

  invoices.forEach(inv => {
    const month = new Date(inv.issue_date).getMonth();
    monthlyData[month].amount += inv.total;
    monthlyData[month].count += 1;
  });

  const nonZeroMonths = monthlyData.filter(m => m.amount > 0);
  const bestMonth = nonZeroMonths.length > 0
    ? nonZeroMonths.reduce((max, m) => m.amount > max.amount ? m : max)
    : { month: 1, amount: 0 };
  const worstMonth = nonZeroMonths.length > 0
    ? nonZeroMonths.reduce((min, m) => m.amount < min.amount ? m : min)
    : { month: 1, amount: 0 };

  const clientMap = new Map<string, ClientData>();
  invoices.forEach(inv => {
    const existing = clientMap.get(inv.client_name);
    if (existing) {
      existing.invoiceCount += 1;
      existing.totalAmount += inv.total;
    } else {
      clientMap.set(inv.client_name, {
        name: inv.client_name,
        invoiceCount: 1,
        totalAmount: inv.total,
      });
    }
  });

  const topClients = Array.from(clientMap.values())
    .sort((a, b) => b.totalAmount - a.totalAmount)
    .slice(0, 10);

  const quarterlyVAT: QuarterlyVAT[] = Array.from({ length: 4 }, (_, i) => ({
    quarter: i + 1,
    base: 0,
    vat: 0,
  }));

  invoices.forEach(inv => {
    const month = new Date(inv.issue_date).getMonth();
    const quarter = Math.floor(month / 3);
    quarterlyVAT[quarter].base += inv.subtotal;
    quarterlyVAT[quarter].vat += inv.vat_12 + inv.vat_21;
  });

  return {
    year,
    totalAmount,
    invoiceCount,
    averageInvoice,
    paidAmount,
    unpaidAmount,
    paymentRate,
    totalVAT,
    bestMonth,
    worstMonth,
    clientCount: clientMap.size,
    newClientCount: 0,
    monthlyData,
    topClients,
    quarterlyVAT,
  };
}

export async function generateAnnualReportPDF(
  invoices: Invoice[],
  profile: UserProfile,
  year: number
): Promise<void> {
  const doc = new jsPDF();
  const stats = calculateAnnualStats(invoices, year);

  generateTitlePage(doc, profile, year);

  doc.addPage();
  generateSummaryPage(doc, stats);

  doc.addPage();
  generateMonthlyChartPage(doc, stats);

  doc.addPage();
  generateTopClientsPage(doc, stats);

  doc.addPage();
  generateVATSummaryPage(doc, stats);

  doc.addPage();
  generateInvoiceListPages(doc, invoices);

  doc.save(`rocni-report-${year}.pdf`);
}

function generateTitlePage(doc: jsPDF, profile: UserProfile, year: number): void {
  doc.setFontSize(40);
  doc.setTextColor(30, 58, 138);
  doc.text('ROČNÍ PŘEHLED', 105, 80, { align: 'center' });
  doc.text('FAKTURACE', 105, 100, { align: 'center' });

  doc.setFontSize(60);
  doc.setTextColor(37, 99, 235);
  doc.text(year.toString(), 105, 130, { align: 'center' });

  doc.setFontSize(16);
  doc.setTextColor(55, 65, 81);
  doc.text(profile.company_name || 'Firma', 105, 160, { align: 'center' });

  if (profile.ico) {
    doc.setFontSize(12);
    doc.setTextColor(107, 114, 128);
    doc.text(`IČ: ${profile.ico}`, 105, 170, { align: 'center' });
  }

  doc.setFontSize(10);
  doc.setTextColor(156, 163, 175);
  doc.text(`Vygenerováno: ${formatDate(new Date().toISOString())}`, 105, 260, { align: 'center' });
}

function generateSummaryPage(doc: jsPDF, stats: AnnualStats): void {
  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text(`SOUHRN ROKU ${stats.year}`, 20, 20);

  doc.setDrawColor(229, 231, 235);
  doc.line(20, 25, 190, 25);

  const summaryData = [
    ['Celkem fakturováno:', formatCurrency(stats.totalAmount)],
    ['Počet faktur:', stats.invoiceCount.toString()],
    ['Průměrná faktura:', formatCurrency(stats.averageInvoice)],
    ['', ''],
    ['Zaplaceno:', formatCurrency(stats.paidAmount)],
    ['Nezaplaceno:', formatCurrency(stats.unpaidAmount)],
    ['Úspěšnost plateb:', `${stats.paymentRate.toFixed(1)} %`],
    ['', ''],
    ['DPH odvedeno:', formatCurrency(stats.totalVAT)],
    ['', ''],
    ['Nejlepší měsíc:', `${MONTH_NAMES[stats.bestMonth.month - 1]} (${formatCurrency(stats.bestMonth.amount)})`],
    ['Nejhorší měsíc:', `${MONTH_NAMES[stats.worstMonth.month - 1]} (${formatCurrency(stats.worstMonth.amount)})`],
    ['', ''],
    ['Počet klientů:', stats.clientCount.toString()],
  ];

  let y = 40;
  doc.setFontSize(12);

  summaryData.forEach(([label, value]) => {
    if (label === '') {
      y += 5;
      return;
    }

    doc.setTextColor(75, 85, 99);
    doc.text(label, 30, y);

    doc.setTextColor(17, 24, 39);
    doc.setFont('helvetica', 'bold');
    doc.text(value, 190, y, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    y += 10;
  });
}

function generateMonthlyChartPage(doc: jsPDF, stats: AnnualStats): void {
  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text('PŘÍJMY PO MĚSÍCÍCH', 20, 20);

  doc.setDrawColor(229, 231, 235);
  doc.line(20, 25, 190, 25);

  const maxAmount = Math.max(...stats.monthlyData.map(m => m.amount), 1);
  const chartHeight = 100;
  const chartWidth = 150;
  const barWidth = 10;
  const startX = 30;
  const startY = 140;

  stats.monthlyData.forEach((data, index) => {
    const barHeight = (data.amount / maxAmount) * chartHeight;
    const x = startX + index * 13;
    const y = startY - barHeight;

    doc.setFillColor(59, 130, 246);
    doc.rect(x, y, barWidth, barHeight, 'F');

    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(MONTH_NAMES[index].substring(0, 3), x + barWidth / 2, startY + 5, { align: 'center' });
  });

  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99);
  let y = 160;

  stats.monthlyData.forEach((data, index) => {
    if (data.amount > 0) {
      doc.text(`${MONTH_NAMES[index]}:`, 30, y);
      doc.text(formatCurrency(data.amount), 80, y);

      const barLength = (data.amount / maxAmount) * 80;
      doc.setFillColor(59, 130, 246);
      doc.rect(100, y - 3, barLength, 4, 'F');

      y += 8;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    }
  });
}

function generateTopClientsPage(doc: jsPDF, stats: AnnualStats): void {
  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text('TOP 10 KLIENTŮ', 20, 20);

  doc.setDrawColor(229, 231, 235);
  doc.line(20, 25, 190, 25);

  const tableData = stats.topClients.map((client, index) => [
    `${index + 1}.`,
    client.name,
    client.invoiceCount.toString(),
    formatCurrency(client.totalAmount),
  ]);

  autoTable(doc, {
    startY: 35,
    head: [['#', 'Klient', 'Faktur', 'Celkem']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 11,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 10,
      textColor: [55, 65, 81],
    },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      1: { cellWidth: 90 },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 45, halign: 'right' },
    },
  });
}

function generateVATSummaryPage(doc: jsPDF, stats: AnnualStats): void {
  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text(`REKAPITULACE DPH ZA ROK ${stats.year}`, 20, 20);

  doc.setDrawColor(229, 231, 235);
  doc.line(20, 25, 190, 25);

  const tableData = stats.quarterlyVAT.map((q) => [
    `Q${q.quarter}`,
    formatCurrency(q.base),
    formatCurrency(q.vat),
  ]);

  const totals = stats.quarterlyVAT.reduce(
    (acc, q) => ({
      base: acc.base + q.base,
      vat: acc.vat + q.vat,
    }),
    { base: 0, vat: 0 }
  );

  tableData.push(['CELKEM', formatCurrency(totals.base), formatCurrency(totals.vat)]);

  autoTable(doc, {
    startY: 35,
    head: [['Kvartál', 'Základ', 'DPH']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 11,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 10,
      textColor: [55, 65, 81],
    },
    columnStyles: {
      0: { cellWidth: 40, halign: 'center' },
      1: { cellWidth: 70, halign: 'right' },
      2: { cellWidth: 70, halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.row.index === tableData.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [243, 244, 246];
      }
    },
  });
}

function generateInvoiceListPages(doc: jsPDF, invoices: Invoice[]): void {
  doc.setFontSize(20);
  doc.setTextColor(30, 58, 138);
  doc.text('SEZNAM VŠECH FAKTUR', 20, 20);

  doc.setDrawColor(229, 231, 235);
  doc.line(20, 25, 190, 25);

  const tableData = invoices.map((inv) => [
    inv.invoice_number,
    formatDate(inv.issue_date),
    inv.client_name,
    formatCurrency(inv.total),
    inv.status === 'paid' ? 'Zaplaceno' : inv.status === 'sent' ? 'Odesláno' : 'Koncept',
  ]);

  autoTable(doc, {
    startY: 35,
    head: [['Číslo', 'Datum', 'Klient', 'Částka', 'Stav']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 10,
      fontStyle: 'bold',
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [55, 65, 81],
    },
    columnStyles: {
      0: { cellWidth: 35 },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 70 },
      3: { cellWidth: 30, halign: 'right' },
      4: { cellWidth: 30, halign: 'center' },
    },
  });
}
