import { QRCodeSVG } from 'qrcode.react';

interface QRPaymentProps {
  iban: string;
  amount: number;
  variableSymbol: string;
  invoiceNumber: string;
}

export default function QRPayment({ iban, amount, variableSymbol, invoiceNumber }: QRPaymentProps) {
  const amountInCurrency = (amount / 100).toFixed(2);

  const spdString = `SPD*1.0*ACC:${iban}*AM:${amountInCurrency}*CC:CZK*X-VS:${variableSymbol}*MSG:Faktura ${invoiceNumber}`;

  return (
    <div className="text-center p-4 bg-white rounded-lg border border-gray-200">
      <QRCodeSVG value={spdString} size={150} level="M" />
      <p className="text-sm text-gray-500 mt-2">Naskenujte pro platbu</p>
    </div>
  );
}
