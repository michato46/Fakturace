import { useState, useRef } from 'react';
import { Camera, Upload, X, Check, Loader } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

interface ScannedData {
  clientName: string;
  clientICO: string;
  clientDIC: string;
  clientAddress: string;
  clientEmail: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  variableSymbol: string;
  items: Array<{
    name: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    vatRate: number;
  }>;
}

interface InvoiceScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataExtracted: (data: ScannedData) => void;
}

export default function InvoiceScanModal({ isOpen, onClose, onDataExtracted }: InvoiceScanModalProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.match(/^(image\/(jpeg|jpg|png)|application\/pdf)$/)) {
      setError('Podporované formáty: JPG, PNG, PDF');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Soubor je příliš velký. Maximum je 10 MB.');
      return;
    }

    if (file.type === 'application/pdf') {
      try {
        setIsProcessing(true);
        const arrayBuffer = await file.arrayBuffer();
        const pdfData = new Uint8Array(arrayBuffer);

        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

        const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise;
        const page = await pdf.getPage(1);

        const scale = 2.0;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Nepodařilo se vytvořit canvas');
        }

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({
          canvasContext: context,
          viewport: viewport,
        }).promise;

        const imageDataUrl = canvas.toDataURL('image/jpeg', 0.95);
        setSelectedImage(imageDataUrl);
        setError(null);
      } catch (err) {
        console.error('Error converting PDF:', err);
        setError('Nepodařilo se načíst PDF. Zkuste nahrát obrázek faktury (JPG, PNG).');
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setSelectedImage(e.target?.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleProcess = async () => {
    if (!selectedImage) return;

    setIsProcessing(true);
    setError(null);

    try {
      const base64Data = selectedImage.split(',')[1];
      const mimeType = selectedImage.split(',')[0].match(/:(.*?);/)?.[1] || 'image/jpeg';

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scan-invoice`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: base64Data,
          mimeType: mimeType,
        }),
      });

      if (!response.ok) {
        throw new Error('Chyba při zpracování faktury');
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Nepodařilo se rozpoznat fakturu');
      }

      const extractedData: ScannedData = {
        clientName: result.data.odberatel?.nazev || '',
        clientICO: result.data.odberatel?.ico || '',
        clientDIC: result.data.odberatel?.dic || '',
        clientAddress: result.data.odberatel?.adresa || '',
        clientEmail: result.data.odberatel?.email || '',
        invoiceNumber: result.data.faktura?.cislo || '',
        issueDate: result.data.faktura?.datum_vystaveni || '',
        dueDate: result.data.faktura?.datum_splatnosti || '',
        variableSymbol: result.data.faktura?.variabilni_symbol || '',
        items: (result.data.polozky || []).map((item: any) => ({
          name: item.nazev || '',
          quantity: item.mnozstvi || 1,
          unit: item.jednotka || 'ks',
          unitPrice: item.cena_za_jednotku || 0,
          vatRate: item.sazba_dph || 21,
        })),
      };

      onDataExtracted(extractedData);
      handleClose();
    } catch (err) {
      console.error('Error processing invoice:', err);
      setError(err instanceof Error ? err.message : 'Chyba při zpracování. Zkuste to znovu.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setSelectedImage(null);
    setError(null);
    setIsProcessing(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">Naskenovat fakturu</h2>
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {!selectedImage ? (
            <div className="space-y-4">
              <p className="text-gray-600 mb-6">
                Vyberte způsob, jakým chcete naskenovat fakturu. AI automaticky rozpozná a vyplní údaje.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <Camera className="w-16 h-16 text-gray-400 group-hover:text-blue-600 mb-4" />
                  <span className="text-lg font-semibold text-gray-700 group-hover:text-blue-600">
                    Vyfotit
                  </span>
                  <span className="text-sm text-gray-500 mt-2">
                    Použít fotoaparát
                  </span>
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <Upload className="w-16 h-16 text-gray-400 group-hover:text-blue-600 mb-4" />
                  <span className="text-lg font-semibold text-gray-700 group-hover:text-blue-600">
                    Nahrát soubor
                  </span>
                  <span className="text-sm text-gray-500 mt-2">
                    JPG, PNG nebo PDF
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,application/pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </button>
              </div>

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm">{error}</p>
                </div>
              )}

              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Tipy pro nejlepší výsledky:</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Ujistěte se, že je faktura dobře osvětlená</li>
                  <li>• Vyfotografujte celou fakturu narovnanou</li>
                  <li>• Text by měl být ostrý a čitelný</li>
                  <li>• Používejte kvalitní snímky nebo PDF</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <img
                  src={selectedImage}
                  alt="Náhled faktury"
                  className="w-full max-h-[400px] object-contain rounded-lg border border-gray-200"
                />
                {!isProcessing && (
                  <button
                    onClick={() => {
                      setSelectedImage(null);
                      setError(null);
                    }}
                    className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-lg hover:bg-gray-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-600" />
                  </button>
                )}
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm">{error}</p>
                </div>
              )}

              {isProcessing && (
                <div className="flex items-center justify-center p-6 bg-blue-50 rounded-lg">
                  <Loader className="w-6 h-6 text-blue-600 animate-spin mr-3" />
                  <span className="text-blue-900 font-medium">AI analyzuje fakturu...</span>
                </div>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t">
                <button
                  onClick={handleClose}
                  disabled={isProcessing}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Zrušit
                </button>
                <button
                  onClick={handleProcess}
                  disabled={isProcessing}
                  className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Zpracovávám...
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      Zpracovat
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
