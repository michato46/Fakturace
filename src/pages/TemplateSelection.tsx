import { useState, useEffect, useRef } from 'react';
import { FileText, Check, Eye, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { UserProfile } from '../types/database';
import { generateInvoiceHTML } from '../utils/pdf-templates';
import { templates, type TemplateType } from '../utils/pdf-templates/template-config';
import QRCode from 'qrcode';
import TemplatePreview from '../components/TemplatePreview';

interface TemplateSelectionProps {
  onSuccess: (message: string) => void;
}

export default function TemplateSelection({ onSuccess }: TemplateSelectionProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('classic');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (previewHtml && iframeRef.current) {
      const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (iframeDoc) {
        iframeDoc.open();
        iframeDoc.write(previewHtml);
        iframeDoc.close();
      }
    }
  }, [previewHtml]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewHtml) {
        setPreviewHtml(null);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [previewHtml]);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setUserProfile(data);
        setSelectedTemplate(data.invoice_template || 'classic');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!userId) {
      return;
    }

    setSaving(true);

    try {
      const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

      const profileData = {
        id: userId,
        invoice_template: selectedTemplate,
      };

      if (existingProfile) {
        const { error } = await supabase
          .from('user_profiles')
          .update({ invoice_template: selectedTemplate, updated_at: new Date().toISOString() })
          .eq('id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_profiles')
          .insert(profileData);

        if (error) throw error;
      }

      onSuccess('Šablona faktury byla úspěšně uložena');
    } catch (error) {
      console.error('Error saving template:', error);
      alert('Chyba při ukládání šablony');
    } finally {
      setSaving(false);
    }
  };

  const handlePreview = async (template: TemplateType) => {
    const mockInvoice = {
      id: 'preview',
      user_id: userId,
      invoice_number: '2025-001',
      document_type: 'Faktura' as const,

      supplier_name: userProfile?.company_name || null,
      supplier_street: userProfile?.street || null,
      supplier_city: userProfile?.city || null,
      supplier_zip: userProfile?.zip || null,
      supplier_ico: userProfile?.ico || null,
      supplier_dic: userProfile?.dic || null,
      supplier_phone: userProfile?.phone || null,
      supplier_email: userProfile?.email || null,
      supplier_bank_account: userProfile?.bank_account || null,

      client_name: 'Klient a.s.',
      client_ico: '87654321',
      client_dic: 'CZ87654321',
      client_address: 'Ulice 456\n602 00 Brno',
      client_street: 'Ulice 456',
      client_city: 'Brno',
      client_zip: '602 00',
      client_phone: null,
      client_email: 'klient@example.com',

      issue_date: new Date().toISOString(),
      due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      taxable_date: new Date().toISOString(),
      payment_method: 'bank_transfer',
      variable_symbol: '2025001',
      constant_symbol: null,
      payment_note: null,
      note: null,

      subtotal: 1200000,
      vat_12: 0,
      vat_21: 252000,
      total: 1452000,
      status: 'draft' as const,

      original_invoice_id: null,
      credit_note_reason: null,
      is_credit_note: false,
      proforma_id: null,

      created_at: new Date().toISOString()
    };

    const mockItems = [
      {
        id: '1',
        invoice_id: 'preview',
        name: 'Webdesign',
        quantity: 10,
        unit: 'hod' as const,
        unit_price: 100000,
        vat_rate: 21 as const,
        total: 1210000
      },
      {
        id: '2',
        invoice_id: 'preview',
        name: 'Hosting',
        quantity: 1,
        unit: 'rok' as const,
        unit_price: 200000,
        vat_rate: 21 as const,
        total: 242000
      }
    ];

    let qrCodeDataUrl = '';

    if (userProfile?.iban && mockInvoice.variable_symbol) {
      try {
        const amountInCurrency = (mockInvoice.total / 100).toFixed(2);
        const spdString = `SPD*1.0*ACC:${userProfile.iban}*AM:${amountInCurrency}*CC:CZK*X-VS:${mockInvoice.variable_symbol}*MSG:Faktura ${mockInvoice.invoice_number}`;
        qrCodeDataUrl = await QRCode.toDataURL(spdString, { width: 80, margin: 1 });
      } catch (error) {
        console.error('Error generating QR code:', error);
      }
    }

    const html = generateInvoiceHTML(mockInvoice, mockItems, userProfile, qrCodeDataUrl, template);
    setPreviewHtml(html);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám šablony...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center gap-3 mb-8">
          <FileText className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Šablony faktur</h1>
            <p className="text-gray-600 mt-1">Vyberte si vzhled PDF exportu vašich faktur</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {templates.map((template) => (
            <div
              key={template.id}
              onClick={() => setSelectedTemplate(template.id)}
              className={`relative cursor-pointer border-2 rounded-lg p-6 transition-all hover:shadow-lg hover:-translate-y-1 ${
                selectedTemplate === template.id
                  ? 'border-blue-600 bg-blue-50 shadow-md'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              {selectedTemplate === template.id && (
                <div className="absolute top-3 right-3 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center shadow-lg z-10">
                  <Check className="w-5 h-5 text-white" />
                </div>
              )}

              <div className="mb-4">
                <div className="aspect-[3/4] bg-gray-50 rounded-lg mb-3 overflow-hidden border-2 border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                  <TemplatePreview template={template.id} />
                </div>
              </div>

              <h3 className="text-xl font-semibold text-gray-900 mb-2">{template.name}</h3>
              <p className="text-sm text-gray-600 mb-4">{template.description}</p>

              <div className="flex gap-1 mb-4">
                <div className="w-6 h-6 rounded-full border border-gray-200" style={{background: template.colors.primary}} />
                <div className="w-6 h-6 rounded-full border border-gray-200" style={{background: template.colors.accent}} />
                <div className="w-6 h-6 rounded-full border border-gray-200" style={{background: template.colors.background}} />
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePreview(template.id);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                <Eye className="w-4 h-4" />
                Náhled PDF
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-6 border-t">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Ukládám...' : 'Uložit výběr'}
          </button>
        </div>
      </div>

      {previewHtml && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewHtml(null)}
        >
          <div
            className="bg-white rounded-lg shadow-xl max-w-5xl w-full h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">Náhled faktury</h3>
              <button
                onClick={() => setPreviewHtml(null)}
                className="p-2 text-gray-500 hover:bg-gray-100 rounded-md transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <iframe
                ref={iframeRef}
                className="w-full h-full border-0"
                title="Náhled faktury"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
