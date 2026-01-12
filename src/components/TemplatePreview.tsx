import type { TemplateType } from '../utils/pdf-templates/template-config';

interface TemplatePreviewProps {
  template: TemplateType;
}

const sampleData = {
  invoiceNumber: '2025001',
  supplierName: 'Vaše firma s.r.o.',
  clientName: 'Klient a.s.',
  items: [
    { name: 'Webdesign', price: '10 000 Kč' },
    { name: 'Hosting', price: '2 000 Kč' }
  ],
  total: '12 000 Kč',
  date: '15.1.2025'
};

const ClassicPreview = () => (
  <div className="w-full h-full bg-white p-4 text-[7px] leading-tight font-sans">
    <div className="text-center mb-3">
      <p className="text-[10px] font-bold mb-1">FAKTURA</p>
      <p className="text-[7px] text-gray-600">{sampleData.invoiceNumber}</p>
    </div>

    <div className="flex justify-between mb-3 text-[6px]">
      <div>
        <p className="font-semibold mb-1">Dodavatel:</p>
        <p>{sampleData.supplierName}</p>
      </div>
      <div className="text-right">
        <p className="font-semibold mb-1">Odběratel:</p>
        <p>{sampleData.clientName}</p>
      </div>
    </div>

    <div className="border-t border-b border-gray-300 py-2 my-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between mb-1">
          <span>{item.name}</span>
          <span>{item.price}</span>
        </div>
      ))}
    </div>

    <div className="text-right">
      <p className="text-[9px] font-bold">Celkem: {sampleData.total}</p>
    </div>
  </div>
);

const ProfessionalPreview = () => (
  <div className="w-full h-full bg-white text-[7px] leading-tight">
    <div className="bg-blue-600 text-white p-3 mb-3">
      <p className="text-[8px] font-bold mb-0.5">{sampleData.supplierName}</p>
      <p className="text-[6px] opacity-90">Faktura {sampleData.invoiceNumber}</p>
    </div>

    <div className="px-3">
      <div className="bg-blue-50 border-l-2 border-blue-600 p-2 mb-2 text-[6px]">
        <p className="font-semibold text-blue-900">Odběratel</p>
        <p className="text-gray-700">{sampleData.clientName}</p>
      </div>

      <div className="mb-2">
        {sampleData.items.map((item, i) => (
          <div key={i} className="flex justify-between py-1 border-b border-gray-200">
            <span>{item.name}</span>
            <span className="font-semibold">{item.price}</span>
          </div>
        ))}
      </div>

      <div className="bg-blue-600 text-white p-2 text-right">
        <span className="text-[10px] font-bold">{sampleData.total}</span>
      </div>
    </div>
  </div>
);

const ModernPreview = () => (
  <div className="w-full h-full bg-white p-4 text-[7px] leading-tight">
    <div className="flex justify-between items-start mb-3">
      <div>
        <p className="text-[10px] font-bold text-gray-900">FAKTURA</p>
        <p className="text-[6px] text-gray-500">{sampleData.invoiceNumber}</p>
      </div>
      <div className="w-12 h-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded"></div>
    </div>

    <div className="space-y-2 mb-3 text-[6px]">
      <div>
        <p className="text-gray-500 text-[5px] uppercase tracking-wide mb-0.5">Dodavatel</p>
        <p className="font-semibold">{sampleData.supplierName}</p>
      </div>
      <div>
        <p className="text-gray-500 text-[5px] uppercase tracking-wide mb-0.5">Odběratel</p>
        <p className="font-semibold">{sampleData.clientName}</p>
      </div>
    </div>

    <div className="space-y-1 mb-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between">
          <span className="text-gray-700">{item.name}</span>
          <span className="font-semibold">{item.price}</span>
        </div>
      ))}
    </div>

    <div className="border-t-2 border-gray-900 pt-2 text-right">
      <p className="text-[10px] font-bold">{sampleData.total}</p>
    </div>
  </div>
);

const MinimalPreview = () => (
  <div className="w-full h-full bg-white p-4 text-[7px] leading-tight font-light">
    <p className="text-[9px] font-light mb-3 tracking-wide">Faktura {sampleData.invoiceNumber}</p>

    <div className="flex justify-between mb-4 text-[6px]">
      <div>
        <p className="text-gray-400 text-[5px] mb-1">OD</p>
        <p>{sampleData.supplierName}</p>
      </div>
      <div className="text-right">
        <p className="text-gray-400 text-[5px] mb-1">PRO</p>
        <p>{sampleData.clientName}</p>
      </div>
    </div>

    <div className="border-t border-gray-200 pt-2 mb-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between mb-1">
          <span>{item.name}</span>
          <span>{item.price}</span>
        </div>
      ))}
    </div>

    <div className="border-t border-gray-300 pt-2 text-right">
      <p className="text-[9px] font-medium">{sampleData.total}</p>
    </div>
  </div>
);

const ElegantPreview = () => (
  <div className="w-full h-full bg-[#faf8f5] p-3 text-[7px] leading-tight">
    <div className="border-2 border-[#b8860b] p-2 mb-3 text-center">
      <p className="text-[10px] font-serif tracking-wider text-[#b8860b]">FAKTURA</p>
      <p className="text-[6px] text-gray-600">{sampleData.invoiceNumber}</p>
    </div>

    <div className="flex justify-between mb-3 text-[6px]">
      <div className="border-l-2 border-[#b8860b] pl-2">
        <p className="text-[5px] text-[#b8860b] mb-0.5">Dodavatel</p>
        <p className="font-serif">{sampleData.supplierName}</p>
      </div>
      <div className="border-r-2 border-[#b8860b] pr-2 text-right">
        <p className="text-[5px] text-[#b8860b] mb-0.5">Odběratel</p>
        <p className="font-serif">{sampleData.clientName}</p>
      </div>
    </div>

    <div className="border-t border-[#b8860b] pt-2 mb-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between font-serif mb-1">
          <span>{item.name}</span>
          <span>{item.price}</span>
        </div>
      ))}
    </div>

    <div className="border-t-2 border-[#b8860b] pt-2 text-center">
      <p className="text-[9px] font-serif text-[#b8860b] font-semibold">{sampleData.total}</p>
    </div>
  </div>
);

const CorporatePreview = () => (
  <div className="w-full h-full bg-white text-[7px] leading-tight">
    <div className="bg-[#2c3e50] text-white p-2 mb-3">
      <p className="text-[8px] font-bold">{sampleData.supplierName}</p>
      <p className="text-[6px] text-gray-300">Faktura č. {sampleData.invoiceNumber}</p>
    </div>

    <div className="px-2">
      <div className="bg-gray-100 p-2 mb-2 text-[6px]">
        <p className="text-[5px] text-gray-600 mb-0.5">ODBĚRATEL</p>
        <p className="font-semibold">{sampleData.clientName}</p>
      </div>

      <table className="w-full mb-2 text-[6px]">
        <thead>
          <tr className="bg-gray-50">
            <th className="text-left p-1 font-semibold">Položka</th>
            <th className="text-right p-1 font-semibold">Cena</th>
          </tr>
        </thead>
        <tbody>
          {sampleData.items.map((item, i) => (
            <tr key={i} className="border-b border-gray-200">
              <td className="p-1">{item.name}</td>
              <td className="text-right p-1">{item.price}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="bg-[#2c3e50] text-white p-2 text-right">
        <span className="text-[10px] font-bold">{sampleData.total}</span>
      </div>
    </div>
  </div>
);

const CreativePreview = () => (
  <div className="w-full h-full bg-gradient-to-br from-purple-50 via-white to-blue-50 p-3 text-[7px] leading-tight">
    <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-2 rounded-lg mb-3">
      <p className="text-[9px] font-bold">FAKTURA</p>
      <p className="text-[6px] opacity-90">{sampleData.invoiceNumber}</p>
    </div>

    <div className="bg-white/80 backdrop-blur-sm rounded-lg p-2 mb-2 shadow-sm text-[6px]">
      <div className="flex justify-between mb-2">
        <div>
          <p className="text-purple-600 font-semibold text-[5px] mb-0.5">Od</p>
          <p>{sampleData.supplierName}</p>
        </div>
        <div className="text-right">
          <p className="text-blue-600 font-semibold text-[5px] mb-0.5">Pro</p>
          <p>{sampleData.clientName}</p>
        </div>
      </div>
    </div>

    <div className="space-y-1 mb-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between bg-white/60 px-2 py-1 rounded">
          <span>{item.name}</span>
          <span className="font-semibold">{item.price}</span>
        </div>
      ))}
    </div>

    <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-2 rounded-lg text-right">
      <span className="text-[10px] font-bold">{sampleData.total}</span>
    </div>
  </div>
);

const BoldPreview = () => (
  <div className="w-full h-full bg-black text-white p-3 text-[7px] leading-tight">
    <div className="mb-3">
      <p className="text-[12px] font-black tracking-tight">FAKTURA</p>
      <p className="text-[7px] text-gray-400">{sampleData.invoiceNumber}</p>
    </div>

    <div className="grid grid-cols-2 gap-2 mb-3 text-[6px]">
      <div className="bg-white/10 p-1.5 rounded">
        <p className="text-gray-400 text-[5px] mb-0.5">DODAVATEL</p>
        <p className="font-bold">{sampleData.supplierName}</p>
      </div>
      <div className="bg-white/10 p-1.5 rounded">
        <p className="text-gray-400 text-[5px] mb-0.5">ODBĚRATEL</p>
        <p className="font-bold">{sampleData.clientName}</p>
      </div>
    </div>

    <div className="space-y-1 mb-2">
      {sampleData.items.map((item, i) => (
        <div key={i} className="flex justify-between bg-white/5 p-1.5">
          <span className="font-semibold">{item.name}</span>
          <span className="font-bold">{item.price}</span>
        </div>
      ))}
    </div>

    <div className="bg-white text-black p-2 text-right">
      <p className="text-[11px] font-black">{sampleData.total}</p>
    </div>
  </div>
);

const SimplePreview = () => (
  <div className="w-full h-full bg-white p-4 text-[7px] leading-tight border-2 border-gray-300">
    <div className="mb-3 pb-2 border-b-2 border-gray-300">
      <p className="text-[10px] font-bold">FAKTURA</p>
      <p className="text-[6px]">{sampleData.invoiceNumber}</p>
    </div>

    <div className="mb-3 text-[6px]">
      <p className="font-bold mb-1">Dodavatel: {sampleData.supplierName}</p>
      <p className="font-bold">Odběratel: {sampleData.clientName}</p>
    </div>

    <table className="w-full mb-2 text-[6px]">
      <tbody>
        {sampleData.items.map((item, i) => (
          <tr key={i} className="border-b border-gray-300">
            <td className="py-1">{item.name}</td>
            <td className="py-1 text-right">{item.price}</td>
          </tr>
        ))}
      </tbody>
    </table>

    <div className="pt-2 border-t-2 border-gray-900 text-right">
      <p className="text-[9px] font-bold">CELKEM: {sampleData.total}</p>
    </div>
  </div>
);

export default function TemplatePreview({ template }: TemplatePreviewProps) {
  switch (template) {
    case 'classic':
      return <ClassicPreview />;
    case 'professional':
      return <ProfessionalPreview />;
    case 'modern':
      return <ModernPreview />;
    case 'minimal':
      return <MinimalPreview />;
    case 'elegant':
      return <ElegantPreview />;
    case 'corporate':
      return <CorporatePreview />;
    case 'creative':
      return <CreativePreview />;
    case 'bold':
      return <BoldPreview />;
    case 'simple':
      return <SimplePreview />;
    default:
      return <ClassicPreview />;
  }
}
