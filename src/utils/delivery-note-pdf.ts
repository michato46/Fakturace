import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserProfile, DeliveryNote, DeliveryNoteItem, Invoice } from '../types/database';
import { formatDate } from './formatters';

interface DeliveryNotePDFData {
  deliveryNote: DeliveryNote;
  items: DeliveryNoteItem[];
  invoice: Invoice;
  profile: UserProfile;
}

export function generateDeliveryNotePDF(data: DeliveryNotePDFData): void {
  const { deliveryNote, items, invoice, profile } = data;
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.width;
  const margin = 20;

  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('DODACÍ LIST', pageWidth / 2, 20, { align: 'center' });

  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(`č. ${deliveryNote.delivery_number}`, pageWidth / 2, 28, { align: 'center' });

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, 32, pageWidth - margin, 32);

  let y = 42;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('K faktuře:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoice_number, margin + 30, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Datum dodání:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.text(formatDate(deliveryNote.delivery_date), margin + 30, y);

  y += 12;
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  const columnWidth = (pageWidth - 2 * margin - 10) / 2;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('DODAVATEL', margin, y);
  doc.text('MÍSTO DODÁNÍ', margin + columnWidth + 10, y);

  y += 7;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');

  const leftY = y;
  if (profile.company_name) {
    doc.text(profile.company_name, margin, y);
    y += 5;
  }

  if (profile.ico) {
    doc.text(`IČ: ${profile.ico}`, margin, y);
    y += 5;
  }

  if (profile.dic) {
    doc.text(`DIČ: ${profile.dic}`, margin, y);
    y += 5;
  }

  if (profile.address) {
    const addressLines = doc.splitTextToSize(profile.address, columnWidth - 5);
    doc.text(addressLines, margin, y);
    y += addressLines.length * 5;
  }

  let rightY = leftY;
  doc.text(deliveryNote.delivery_name, margin + columnWidth + 10, rightY);
  rightY += 5;

  if (deliveryNote.delivery_address) {
    const deliveryAddressLines = doc.splitTextToSize(
      deliveryNote.delivery_address,
      columnWidth - 5
    );
    doc.text(deliveryAddressLines, margin + columnWidth + 10, rightY);
    rightY += deliveryAddressLines.length * 5;
  }

  if (deliveryNote.delivery_contact) {
    doc.text(`Kontakt: ${deliveryNote.delivery_contact}`, margin + columnWidth + 10, rightY);
    rightY += 5;
  }

  y = Math.max(y, rightY);
  y += 8;

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('POLOŽKY', margin, y);
  y += 8;

  const tableData = items.map(item => [
    item.name,
    item.quantity.toString(),
    item.delivered_quantity.toString(),
    item.unit,
  ]);

  (doc as any).autoTable({
    startY: y,
    head: [['Název', 'Objednáno', 'Dodáno', 'Jednotka']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 10,
      cellPadding: 5,
    },
    headStyles: {
      fillColor: [240, 240, 240],
      textColor: [50, 50, 50],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: pageWidth - 2 * margin - 60 },
      1: { cellWidth: 20, halign: 'right' },
      2: { cellWidth: 20, halign: 'right' },
      3: { cellWidth: 20, halign: 'center' },
    },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  if (deliveryNote.note) {
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    doc.setFont('helvetica', 'bold');
    doc.text('Poznámka:', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    const noteLines = doc.splitTextToSize(deliveryNote.note, pageWidth - 2 * margin);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 5 + 8;
  }

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 15;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Převzal:', margin, y);
  doc.text('Datum:', margin + 80, y);

  y += 5;
  doc.setDrawColor(150, 150, 150);
  doc.line(margin, y, margin + 70, y);
  doc.line(margin + 80, y, margin + 150, y);

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Podpis:', margin, y);

  y += 5;
  doc.line(margin, y, margin + 70, y);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(120, 120, 120);
  const pageHeight = doc.internal.pageSize.height;
  doc.text(
    'Tento doklad byl vygenerován elektronicky.',
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  doc.save(`dodaci-list-${deliveryNote.delivery_number}.pdf`);
}
