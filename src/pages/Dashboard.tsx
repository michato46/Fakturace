import { useState, useEffect } from 'react';
import { Plus, FileText, Eye, Edit, Trash2, TrendingUp, Clock, CheckCircle, AlertCircle, ArrowUp, ArrowDown, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { supabase } from '../lib/supabase';
import type { Invoice } from '../types/database';
import { formatCurrency, formatDate } from '../utils/formatters';

interface DashboardProps {
  onNavigate: (route: { page: 'new' } | { page: 'detail'; id: string }) => void;
}

interface Stats {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
}

interface ExtendedStats {
  averageInvoice: number;
  averageDaysToPay: number;
  paymentSuccessRate: number;
  monthlyChange: number;
}

interface MonthlyData {
  month: string;
  paid: number;
  issued: number;
}

interface TopClient {
  name: string;
  invoiceCount: number;
  totalAmount: number;
  percentage: number;
}

type PeriodFilter = 'month' | '6months' | 'year' | 'lastYear' | 'custom';

const statusColors = {
  draft: 'bg-gray-100 text-gray-800',
  sent: 'bg-blue-100 text-blue-800',
  paid: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
};

const statusLabels = {
  draft: 'Koncept',
  sent: 'Odesláno',
  paid: 'Zaplaceno',
  overdue: 'Po splatnosti',
};

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, paid: 0, pending: 0, overdue: 0 });
  const [extendedStats, setExtendedStats] = useState<ExtendedStats>({
    averageInvoice: 0,
    averageDaysToPay: 0,
    paymentSuccessRate: 0,
    monthlyChange: 0
  });
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [topClients, setTopClients] = useState<TopClient[]>([]);
  const [sparklineData, setSparklineData] = useState<number[]>([]);
  const [period, setPeriod] = useState<PeriodFilter>('6months');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [period]);

  const getPeriodDates = () => {
    const now = new Date();
    const start = new Date();

    switch (period) {
      case 'month':
        start.setMonth(now.getMonth() - 1);
        break;
      case '6months':
        start.setMonth(now.getMonth() - 6);
        break;
      case 'year':
        start.setFullYear(now.getFullYear(), 0, 1);
        break;
      case 'lastYear':
        start.setFullYear(now.getFullYear() - 1, 0, 1);
        now.setFullYear(now.getFullYear() - 1, 11, 31);
        break;
      default:
        start.setMonth(now.getMonth() - 6);
    }

    return { start: start.toISOString(), end: now.toISOString() };
  };

  const loadDashboardData = async () => {
    try {
      const { start, end } = getPeriodDates();

      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .gte('issue_date', start)
        .lte('issue_date', end)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const invoiceData = data || [];
      setInvoices(invoiceData);

      const paidInvoices = invoiceData.filter(inv => inv.status === 'paid');
      const paidTotal = paidInvoices.reduce((sum, inv) => sum + inv.total, 0);

      const pendingTotal = invoiceData
        .filter(inv => inv.status === 'draft' || inv.status === 'sent')
        .reduce((sum, inv) => sum + inv.total, 0);

      const overdueCount = invoiceData.filter(inv => inv.status === 'overdue').length;

      setStats({
        total: invoiceData.length,
        paid: paidTotal,
        pending: pendingTotal,
        overdue: overdueCount,
      });

      const avgInvoice = invoiceData.length > 0 ? invoiceData.reduce((sum, inv) => sum + inv.total, 0) / invoiceData.length : 0;

      const paidWithDates = paidInvoices.filter(inv => inv.issue_date && inv.due_date);
      const avgDays = paidWithDates.length > 0
        ? paidWithDates.reduce((sum, inv) => {
            const issued = new Date(inv.issue_date);
            const due = new Date(inv.due_date);
            return sum + Math.floor((due.getTime() - issued.getTime()) / (1000 * 60 * 60 * 24));
          }, 0) / paidWithDates.length
        : 0;

      const successRate = invoiceData.length > 0 ? (paidInvoices.length / invoiceData.length) * 100 : 0;

      const thisMonth = new Date();
      thisMonth.setDate(1);
      const lastMonth = new Date(thisMonth);
      lastMonth.setMonth(lastMonth.getMonth() - 1);

      const thisMonthTotal = invoiceData
        .filter(inv => new Date(inv.issue_date) >= thisMonth)
        .reduce((sum, inv) => sum + inv.total, 0);

      const lastMonthTotal = invoiceData
        .filter(inv => {
          const date = new Date(inv.issue_date);
          return date >= lastMonth && date < thisMonth;
        })
        .reduce((sum, inv) => sum + inv.total, 0);

      const monthChange = lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 : 0;

      setExtendedStats({
        averageInvoice: avgInvoice,
        averageDaysToPay: avgDays,
        paymentSuccessRate: successRate,
        monthlyChange: monthChange
      });

      const monthlyMap = new Map<string, { paid: number; issued: number }>();
      const months = ['Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čer', 'Čvn', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'];

      invoiceData.forEach(inv => {
        const date = new Date(inv.issue_date);
        const key = `${months[date.getMonth()]} ${date.getFullYear().toString().slice(-2)}`;

        if (!monthlyMap.has(key)) {
          monthlyMap.set(key, { paid: 0, issued: 0 });
        }

        const entry = monthlyMap.get(key)!;
        entry.issued += inv.total;
        if (inv.status === 'paid') {
          entry.paid += inv.total;
        }
      });

      const monthlyArray: MonthlyData[] = Array.from(monthlyMap.entries())
        .map(([month, data]) => ({ month, ...data }))
        .slice(-12);

      setMonthlyData(monthlyArray);

      const sparkline = monthlyArray.slice(-6).map(m => m.issued);
      setSparklineData(sparkline);

      const clientMap = new Map<string, { count: number; total: number }>();

      invoiceData.forEach(inv => {
        if (!clientMap.has(inv.client_name)) {
          clientMap.set(inv.client_name, { count: 0, total: 0 });
        }
        const client = clientMap.get(inv.client_name)!;
        client.count += 1;
        client.total += inv.total;
      });

      const totalRevenue = invoiceData.reduce((sum, inv) => sum + inv.total, 0);

      const topClientsArray: TopClient[] = Array.from(clientMap.entries())
        .map(([name, data]) => ({
          name,
          invoiceCount: data.count,
          totalAmount: data.total,
          percentage: totalRevenue > 0 ? (data.total / totalRevenue) * 100 : 0
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount)
        .slice(0, 5);

      setTopClients(topClientsArray);

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteInvoice = async (id: string) => {
    if (!confirm('Opravdu chcete smazat tuto fakturu?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);

      if (error) throw error;

      await loadDashboardData();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      alert('Chyba při mazání faktury');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Načítám data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Přehled vašich faktur</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="appearance-none pl-10 pr-10 py-2 border border-gray-300 rounded-md bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="month">Tento měsíc</option>
              <option value="6months">Posledních 6 měsíců</option>
              <option value="year">Tento rok</option>
              <option value="lastYear">Minulý rok</option>
            </select>
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <button
            onClick={() => onNavigate({ page: 'new' })}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Nová faktura
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Celkem faktur</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          {sparklineData.length > 0 && (
            <div className="h-8">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklineData.map((value, idx) => ({ value, idx }))}>
                  <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Zaplaceno</p>
              <p className="text-3xl font-bold text-green-600 mt-2">{formatCurrency(stats.paid)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Čeká na platbu</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{formatCurrency(stats.pending)}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Po splatnosti</p>
              <p className="text-3xl font-bold text-red-600 mt-2">{stats.overdue}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-lg">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Průměrná faktura</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{formatCurrency(extendedStats.averageInvoice)}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Průměrná splatnost</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{Math.round(extendedStats.averageDaysToPay)} dní</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Úspěšnost plateb</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{extendedStats.paymentSuccessRate.toFixed(1)}%</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Tento měsíc vs. minulý</p>
              <div className="flex items-center gap-2 mt-2">
                <p className={`text-2xl font-bold ${extendedStats.monthlyChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {extendedStats.monthlyChange >= 0 ? '+' : ''}{extendedStats.monthlyChange.toFixed(1)}%
                </p>
                {extendedStats.monthlyChange >= 0 ? (
                  <ArrowUp className="w-5 h-5 text-green-600" />
                ) : (
                  <ArrowDown className="w-5 h-5 text-red-600" />
                )}
              </div>
            </div>
            <div className={`p-3 ${extendedStats.monthlyChange >= 0 ? 'bg-green-100' : 'bg-red-100'} rounded-lg`}>
              <TrendingUp className={`w-6 h-6 ${extendedStats.monthlyChange >= 0 ? 'text-green-600' : 'text-red-600'}`} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Přehled příjmů</h2>
            <p className="text-sm text-gray-600 mt-1">Posledních 12 měsíců</p>
          </div>
          <div className="p-6">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData}>
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '0.375rem' }}
                  />
                  <Bar dataKey="paid" fill="#22c55e" name="Zaplaceno" />
                  <Bar dataKey="issued" fill="#3b82f6" name="Vystaveno" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                Zatím nejsou dostupná data
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">Top 5 klientů</h2>
            <p className="text-sm text-gray-600 mt-1">Podle celkového obratu</p>
          </div>
          <div className="p-6">
            {topClients.length > 0 ? (
              <div className="space-y-4">
                {topClients.map((client, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-900">{client.name}</span>
                          <span className="text-sm font-semibold text-gray-900">{formatCurrency(client.totalAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-sm text-gray-600">{client.invoiceCount} {client.invoiceCount === 1 ? 'faktura' : 'faktur'}</span>
                          <span className="text-sm text-gray-600">{client.percentage.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${client.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                Zatím nejsou dostupná data
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Poslední faktury</h2>
        </div>

        {invoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Zatím nemáte žádné faktury</h3>
            <p className="text-gray-600 mb-6">Začněte vytvořením své první faktury</p>
            <button
              onClick={() => onNavigate({ page: 'new' })}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Vytvořit fakturu
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Číslo faktury
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Klient
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Datum vystavení
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Splatnost
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Částka
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stav
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Akce
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{invoice.invoice_number}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{invoice.client_name}</div>
                      {invoice.client_ico && (
                        <div className="text-sm text-gray-500">IČO: {invoice.client_ico}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatDate(invoice.issue_date)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatDate(invoice.due_date)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-sm font-semibold text-gray-900">
                        {formatCurrency(invoice.total)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                          statusColors[invoice.status]
                        }`}
                      >
                        {statusLabels[invoice.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onNavigate({ page: 'detail', id: invoice.id })}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Zobrazit"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => alert('Funkce úpravy bude přidána')}
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-md transition-colors"
                          title="Upravit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteInvoice(invoice.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="Smazat"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
