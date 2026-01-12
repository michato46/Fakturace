import { useState, useEffect } from 'react';
import { FileText, Download, TrendingUp, Users, DollarSign, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../utils/formatters';
import { generateAnnualReportPDF } from '../utils/annual-report-pdf';
import type { Invoice, UserProfile } from '../types/database';

interface AnnualReportProps {
  onNavigate: (route: { page: string }) => void;
}

interface YearStats {
  invoiceCount: number;
  totalAmount: number;
  paidAmount: number;
  clientCount: number;
}

export default function AnnualReport({ onNavigate }: AnnualReportProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [stats, setStats] = useState<YearStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (profile) {
      loadStats();
    }
  }, [profile, selectedYear]);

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
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .gte('issue_date', `${selectedYear}-01-01`)
        .lte('issue_date', `${selectedYear}-12-31`);

      if (error) throw error;

      const invoices = data || [];
      const clientNames = new Set(invoices.map(inv => inv.client_name));

      setStats({
        invoiceCount: invoices.length,
        totalAmount: invoices.reduce((sum, inv) => sum + inv.total, 0),
        paidAmount: invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.total, 0),
        clientCount: clientNames.size,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePDF = async () => {
    if (!profile) return;

    try {
      setGenerating(true);
      setProgress(10);

      const { data: invoices, error } = await supabase
        .from('invoices')
        .select('*')
        .gte('issue_date', `${selectedYear}-01-01`)
        .lte('issue_date', `${selectedYear}-12-31`)
        .order('issue_date', { ascending: true });

      if (error) throw error;
      setProgress(40);

      if (!invoices || invoices.length === 0) {
        alert('Pro vybraný rok nejsou k dispozici žádné faktury.');
        return;
      }

      setProgress(60);

      await generateAnnualReportPDF(invoices, profile, selectedYear);

      setProgress(100);

      setTimeout(() => {
        setProgress(0);
      }, 1000);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Chyba při generování PDF reportu.');
    } finally {
      setGenerating(false);
    }
  };

  const availableYears = Array.from(
    { length: 5 },
    (_, i) => new Date().getFullYear() - i
  );

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Načítám...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-6">
          <FileText className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Roční report</h1>
        </div>

        <p className="text-gray-600">
          Vygenerujte komplexní PDF report se statistikami, grafy a přehledem faktur za vybraný rok.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Calendar className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Výběr roku</h2>
        </div>

        <div className="mb-6">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
            disabled={generating}
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
              <div className="flex items-center gap-3 mb-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">Počet faktur</span>
              </div>
              <div className="text-2xl font-bold text-blue-900">{stats.invoiceCount}</div>
            </div>

            <div className="bg-green-50 rounded-lg p-4 border border-green-100">
              <div className="flex items-center gap-3 mb-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-green-900">Celkem fakturováno</span>
              </div>
              <div className="text-2xl font-bold text-green-900">
                {formatCurrency(stats.totalAmount)}
              </div>
            </div>

            <div className="bg-purple-50 rounded-lg p-4 border border-purple-100">
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <span className="text-sm font-medium text-purple-900">Zaplaceno</span>
              </div>
              <div className="text-2xl font-bold text-purple-900">
                {formatCurrency(stats.paidAmount)}
              </div>
            </div>

            <div className="bg-orange-50 rounded-lg p-4 border border-orange-100">
              <div className="flex items-center gap-3 mb-2">
                <Users className="w-5 h-5 text-orange-600" />
                <span className="text-sm font-medium text-orange-900">Počet klientů</span>
              </div>
              <div className="text-2xl font-bold text-orange-900">{stats.clientCount}</div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4">
          <button
            onClick={handleGeneratePDF}
            disabled={generating || !stats || stats.invoiceCount === 0}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-lg font-medium"
          >
            <Download className="w-5 h-5" />
            {generating ? 'Generuji PDF report...' : 'Stáhnout PDF report'}
          </button>

          {generating && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>Generuji report...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {stats && stats.invoiceCount === 0 && (
            <div className="text-sm text-gray-500 text-center">
              Pro vybraný rok nejsou k dispozici žádné faktury.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Co obsahuje roční report?
        </h3>

        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              1
            </div>
            <div>
              <div className="font-medium text-gray-900">Titulní stránka</div>
              <div className="text-sm text-gray-600">S logem a identifikací vaší firmy</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              2
            </div>
            <div>
              <div className="font-medium text-gray-900">Souhrnné statistiky</div>
              <div className="text-sm text-gray-600">Celková fakturace, průměrná faktura, úspěšnost plateb, počet klientů</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              3
            </div>
            <div>
              <div className="font-medium text-gray-900">Graf příjmů po měsících</div>
              <div className="text-sm text-gray-600">Vizualizace příjmů v průběhu roku</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              4
            </div>
            <div>
              <div className="font-medium text-gray-900">Top 10 klientů</div>
              <div className="text-sm text-gray-600">Přehled nejvýznamnějších zákazníků podle obratu</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              5
            </div>
            <div>
              <div className="font-medium text-gray-900">Rekapitulace DPH</div>
              <div className="text-sm text-gray-600">Čtvrtletní souhrn základu daně a DPH</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
              6
            </div>
            <div>
              <div className="font-medium text-gray-900">Seznam všech faktur</div>
              <div className="text-sm text-gray-600">Kompletní přehled všech faktur včetně stavů</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
