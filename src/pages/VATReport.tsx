import { useState, useEffect } from 'react';
import { FileText, Download, Calendar, AlertTriangle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency, formatDate } from '../utils/formatters';
import type { Invoice, UserProfile } from '../types/database';

interface VATReportProps {
  onNavigate: (route: { page: string }) => void;
}

interface VATSummary {
  rate: number;
  base: number;
  vat: number;
  total: number;
}

interface ControlReportItem {
  clientName: string;
  clientDIC: string | null;
  base: number;
  vat: number;
}

export default function VATReport({ onNavigate }: VATReportProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (profile && selectedPeriod) {
      loadInvoices();
    }
  }, [profile, selectedYear, selectedPeriod]);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;
      setProfile(data);

      if (data?.vat_period_type === 'quarterly') {
        const currentQuarter = Math.floor(new Date().getMonth() / 3) + 1;
        setSelectedPeriod(`Q${currentQuarter}`);
      } else {
        const currentMonth = new Date().getMonth() + 1;
        setSelectedPeriod(String(currentMonth));
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadInvoices = async () => {
    try {
      const { startDate, endDate } = getPeriodDates();

      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .gte('taxable_date', startDate)
        .lte('taxable_date', endDate)
        .in('status', ['sent', 'paid'])
        .order('taxable_date', { ascending: true });

      if (error) throw error;
      setInvoices(data || []);
    } catch (error) {
      console.error('Error loading invoices:', error);
    }
  };

  const getPeriodDates = (): { startDate: string; endDate: string } => {
    if (profile?.vat_period_type === 'quarterly') {
      const quarter = parseInt(selectedPeriod.replace('Q', ''));
      const startMonth = (quarter - 1) * 3;
      const endMonth = startMonth + 2;

      return {
        startDate: `${selectedYear}-${String(startMonth + 1).padStart(2, '0')}-01`,
        endDate: `${selectedYear}-${String(endMonth + 1).padStart(2, '0')}-${new Date(selectedYear, endMonth + 1, 0).getDate()}`,
      };
    } else {
      const month = parseInt(selectedPeriod);
      return {
        startDate: `${selectedYear}-${String(month).padStart(2, '0')}-01`,
        endDate: `${selectedYear}-${String(month).padStart(2, '0')}-${new Date(selectedYear, month, 0).getDate()}`,
      };
    }
  };

  const getPeriodName = (): string => {
    if (profile?.vat_period_type === 'quarterly') {
      const quarter = parseInt(selectedPeriod.replace('Q', ''));
      const months = ['leden - březen', 'duben - červen', 'červenec - září', 'říjen - prosinec'];
      return `Q${quarter} ${selectedYear} (${months[quarter - 1]})`;
    } else {
      const monthNames = [
        'leden', 'únor', 'březen', 'duben', 'květen', 'červen',
        'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'
      ];
      return `${monthNames[parseInt(selectedPeriod) - 1]} ${selectedYear}`;
    }
  };

  const calculateVATSummary = (): VATSummary[] => {
    const summary: Record<number, VATSummary> = {
      0: { rate: 0, base: 0, vat: 0, total: 0 },
      12: { rate: 12, base: 0, vat: 0, total: 0 },
      21: { rate: 21, base: 0, vat: 0, total: 0 },
    };

    invoices.forEach(invoice => {
      const base21 = Math.round((invoice.vat_21 / 0.21) * 100) / 100;
      const base12 = Math.round((invoice.vat_12 / 0.12) * 100) / 100;
      const base0 = invoice.subtotal - base21 - base12;

      if (base21 > 0) {
        summary[21].base += base21;
        summary[21].vat += invoice.vat_21;
        summary[21].total += base21 + invoice.vat_21;
      }

      if (base12 > 0) {
        summary[12].base += base12;
        summary[12].vat += invoice.vat_12;
        summary[12].total += base12 + invoice.vat_12;
      }

      if (base0 > 0) {
        summary[0].base += base0;
        summary[0].total += base0;
      }
    });

    return Object.values(summary).filter(s => s.total > 0);
  };

  const getTotalVAT = (): number => {
    return invoices.reduce((sum, inv) => sum + inv.vat_12 + inv.vat_21, 0);
  };

  const getControlReportItems = (): ControlReportItem[] => {
    return invoices
      .filter(inv => inv.total / 100 > 10000)
      .map(inv => {
        const base21 = Math.round((inv.vat_21 / 0.21) * 100) / 100;
        const base12 = Math.round((inv.vat_12 / 0.12) * 100) / 100;

        return {
          clientName: inv.client_name,
          clientDIC: inv.client_dic,
          base: base21 + base12,
          vat: inv.vat_12 + inv.vat_21,
        };
      });
  };

  const getMissingDICCount = (): number => {
    return invoices.filter(inv => inv.total / 100 > 10000 && !inv.client_dic).length;
  };

  const exportToCSV = () => {
    const headers = ['Číslo', 'Datum', 'DUZP', 'Klient', 'Základ', 'DPH 12%', 'DPH 21%', 'Celkem'];
    const rows = invoices.map(inv => [
      inv.invoice_number,
      formatDate(inv.issue_date),
      formatDate(inv.taxable_date || inv.issue_date),
      inv.client_name,
      (inv.subtotal / 100).toFixed(2),
      (inv.vat_12 / 100).toFixed(2),
      (inv.vat_21 / 100).toFixed(2),
      (inv.total / 100).toFixed(2),
    ]);

    const csv = [headers, ...rows].map(row => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `dph-${selectedYear}-${selectedPeriod}.csv`;
    link.click();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám...</div>
        </div>
      </div>
    );
  }

  if (!profile?.vat_payer) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600" />
            <h2 className="text-lg font-semibold text-yellow-900">
              Nejste plátce DPH
            </h2>
          </div>
          <p className="text-yellow-800 mb-4">
            Pro použití této funkce musíte být registrovaný jako plátce DPH. Nastavte to v profilu.
          </p>
          <button
            onClick={() => onNavigate({ page: 'settings' })}
            className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 transition-colors"
          >
            Přejít do nastavení
          </button>
        </div>
      </div>
    );
  }

  const summary = calculateVATSummary();
  const totalVAT = getTotalVAT();
  const controlItems = getControlReportItems();
  const missingDICCount = getMissingDICCount();

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Přiznání k DPH</h1>
          </div>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Stáhnout CSV
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Calendar className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Výběr období</h2>
          </div>

          <div className="flex gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rok
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {[2024, 2025, 2026].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {profile.vat_period_type === 'quarterly' ? 'Čtvrtletí' : 'Měsíc'}
              </label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {profile.vat_period_type === 'quarterly' ? (
                  <>
                    <option value="Q1">Q1 - leden až březen</option>
                    <option value="Q2">Q2 - duben až červen</option>
                    <option value="Q3">Q3 - červenec až září</option>
                    <option value="Q4">Q4 - říjen až prosinec</option>
                  </>
                ) : (
                  <>
                    {['leden', 'únor', 'březen', 'duben', 'květen', 'červen',
                      'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'].map((month, idx) => (
                      <option key={idx + 1} value={idx + 1}>{month}</option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          PŘIZNÁNÍ K DPH - {getPeriodName()}
        </h2>

        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            USKUTEČNĚNÁ ZDANITELNÁ PLNĚNÍ (vydané faktury)
          </h3>

          <div className="border border-gray-300 rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Sazba DPH</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">Základ daně</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">DPH</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900">Celkem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {summary.map((item) => (
                  <tr key={item.rate}>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.rate}%</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(Math.round(item.base))}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(Math.round(item.vat))}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(Math.round(item.total))}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td className="px-4 py-3 text-sm text-gray-900">CELKEM</td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(Math.round(summary.reduce((sum, s) => sum + s.base, 0)))}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(Math.round(summary.reduce((sum, s) => sum + s.vat, 0)))}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(Math.round(summary.reduce((sum, s) => sum + s.total, 0)))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-blue-900">DAŇOVÁ POVINNOST:</span>
            <span className="text-2xl font-bold text-blue-900">{formatCurrency(totalVAT)}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Seznam dokladů</h3>

        {invoices.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            V tomto období nejsou žádné odeslané nebo zaplacené faktury
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">Číslo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">Datum</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">DUZP</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">Klient</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Základ</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">DPH 12%</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">DPH 21%</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Celkem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-900">{invoice.invoice_number}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{formatDate(invoice.issue_date)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(invoice.taxable_date || invoice.issue_date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{invoice.client_name}</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(invoice.subtotal)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(invoice.vat_12)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(invoice.vat_21)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right font-medium text-gray-900">
                      {formatCurrency(invoice.total)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td colSpan={4} className="px-4 py-3 text-sm text-gray-900">CELKEM</td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(invoices.reduce((sum, inv) => sum + inv.subtotal, 0))}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(invoices.reduce((sum, inv) => sum + inv.vat_12, 0))}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(invoices.reduce((sum, inv) => sum + inv.vat_21, 0))}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-gray-900">
                    {formatCurrency(invoices.reduce((sum, inv) => sum + inv.total, 0))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {controlItems.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Kontrolní hlášení - Sekce A.4
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Uskutečněná zdanitelná plnění nad 10 000 Kč
          </p>

          {missingDICCount > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span className="text-sm font-medium text-red-900">
                  {missingDICCount} {missingDICCount === 1 ? 'faktura' : 'faktury'} nad 10 000 Kč nemá vyplněné DIČ odběratele
                </span>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">Odběratel</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-900">DIČ</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">Základ daně</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-900">DPH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {controlItems.map((item, idx) => (
                  <tr key={idx} className={!item.clientDIC ? 'bg-red-50' : ''}>
                    <td className="px-4 py-3 text-sm text-gray-900">{item.clientName}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {item.clientDIC || (
                        <span className="text-red-600 font-medium">CHYBÍ</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(Math.round(item.base))}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-gray-900">
                      {formatCurrency(Math.round(item.vat))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
