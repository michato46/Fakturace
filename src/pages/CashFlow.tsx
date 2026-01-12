import { useState, useEffect } from "react";
import {
  TrendingUp,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "../lib/supabase";
import { formatCurrency, formatDate } from "../utils/formatters";
import { Invoice } from "../types/database";

interface CashFlowProps {
  onNavigate: (route: any) => void;
}

interface CashFlowData {
  date: string;
  received: number;
  expected: number;
  cumulative: number;
}

interface PaymentExpectation {
  invoice: Invoice;
  daysUntilDue: number;
  isOverdue: boolean;
  estimatedPaymentDate: string;
  clientAvgDelay: number;
}

type Period = "week" | "month" | "quarter";
type Filter = "all" | "this_week" | "this_month" | "overdue";

export default function CashFlow({ onNavigate }: CashFlowProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>("month");
  const [filter, setFilter] = useState<Filter>("all");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [cashFlowData, setCashFlowData] = useState<CashFlowData[]>([]);
  const [paymentExpectations, setPaymentExpectations] = useState<PaymentExpectation[]>([]);

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    if (invoices.length > 0) {
      generateCashFlowData();
      generatePaymentExpectations();
    }
  }, [invoices, period]);

  const fetchInvoices = async () => {
    try {
      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .order("due_date", { ascending: true });

      if (error) throw error;
      setInvoices(data || []);
    } catch (error) {
      console.error("Error fetching invoices:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateCashFlowData = () => {
    const now = new Date();
    const data: CashFlowData[] = [];
    let cumulative = 0;

    const startDate = new Date(now);
    const endDate = new Date(now);

    if (period === "week") {
      startDate.setDate(now.getDate() - 30);
      endDate.setDate(now.getDate() + 7);
    } else if (period === "month") {
      startDate.setDate(1);
      startDate.setMonth(now.getMonth() - 2);
      endDate.setMonth(now.getMonth() + 1);
      endDate.setDate(0);
    } else {
      startDate.setMonth(now.getMonth() - 3);
      endDate.setMonth(now.getMonth() + 3);
    }

    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const step = period === "week" ? 1 : period === "month" ? 7 : 14;

    for (let i = 0; i <= daysDiff; i += step) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);

      const dateStr = date.toISOString().split("T")[0];
      const received = invoices
        .filter((inv) => inv.status === "paid" && inv.due_date <= dateStr)
        .reduce((sum, inv) => sum + inv.total, 0);

      const expected = invoices
        .filter((inv) => inv.status !== "paid" && inv.due_date <= dateStr)
        .reduce((sum, inv) => sum + inv.total, 0);

      cumulative = received;

      data.push({
        date: formatDate(dateStr),
        received: Math.round(received),
        expected: Math.round(expected),
        cumulative: Math.round(cumulative),
      });
    }

    setCashFlowData(data);
  };

  const generatePaymentExpectations = () => {
    const now = new Date();
    const expectations: PaymentExpectation[] = [];

    invoices
      .filter((inv) => inv.status !== "paid")
      .forEach((invoice) => {
        const dueDate = new Date(invoice.due_date);
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        const isOverdue = daysUntilDue < 0;

        const clientInvoices = invoices.filter(
          (inv) => inv.client_name === invoice.client_name && inv.status === "paid"
        );

        let clientAvgDelay = 0;
        if (clientInvoices.length > 0) {
          const delays = clientInvoices.map((inv) => {
            const due = new Date(inv.due_date);
            const paid = new Date(inv.created_at);
            return Math.ceil((paid.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
          });
          clientAvgDelay = Math.round(delays.reduce((a, b) => a + b, 0) / delays.length);
        }

        const estimatedDate = new Date(dueDate);
        estimatedDate.setDate(estimatedDate.getDate() + Math.max(0, clientAvgDelay));

        expectations.push({
          invoice,
          daysUntilDue,
          isOverdue,
          estimatedPaymentDate: estimatedDate.toISOString().split("T")[0],
          clientAvgDelay,
        });
      });

    setPaymentExpectations(expectations.sort((a, b) => a.daysUntilDue - b.daysUntilDue));
  };

  const getFilteredExpectations = () => {
    const now = new Date();
    const weekFromNow = new Date(now);
    weekFromNow.setDate(now.getDate() + 7);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    return paymentExpectations.filter((exp) => {
      const dueDate = new Date(exp.invoice.due_date);

      if (filter === "overdue") return exp.isOverdue;
      if (filter === "this_week") return dueDate <= weekFromNow && !exp.isOverdue;
      if (filter === "this_month") return dueDate <= endOfMonth && !exp.isOverdue;
      return true;
    });
  };

  const calculateMetrics = () => {
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const endOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0);

    const thisMonthInvoices = invoices.filter((inv) => {
      const dueDate = new Date(inv.due_date);
      return dueDate >= new Date(now.getFullYear(), now.getMonth(), 1) && dueDate <= endOfMonth;
    });

    const expected = thisMonthInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const expectedCount = thisMonthInvoices.length;

    const received = thisMonthInvoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => sum + inv.total, 0);
    const receivedPercent = expected > 0 ? Math.round((received / expected) * 100) : 0;

    const overdue = invoices.filter(
      (inv) => inv.status !== "paid" && new Date(inv.due_date) < now
    );
    const overdueAmount = overdue.reduce((sum, inv) => sum + inv.total, 0);
    const overdueCount = overdue.length;

    const nextMonthInvoices = invoices.filter((inv) => {
      const dueDate = new Date(inv.due_date);
      return dueDate >= nextMonth && dueDate <= endOfNextMonth;
    });
    const forecast = nextMonthInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const forecastCount = nextMonthInvoices.length;

    return {
      expected,
      expectedCount,
      received,
      receivedPercent,
      overdueAmount,
      overdueCount,
      forecast,
      forecastCount,
    };
  };

  const exportToCSV = () => {
    const filtered = getFilteredExpectations();
    const csv = [
      ["Splatnost", "Klient", "Číslo faktury", "Částka", "Stav", "Dní do/po splatnosti", "Očekávaná platba"],
      ...filtered.map((exp) => [
        formatDate(exp.invoice.due_date),
        exp.invoice.client_name,
        exp.invoice.invoice_number,
        exp.invoice.total.toFixed(2),
        exp.invoice.status === "paid" ? "Zaplaceno" : exp.isOverdue ? "Po splatnosti" : "Čeká",
        exp.daysUntilDue.toString(),
        exp.clientAvgDelay > 0 ? `~${exp.clientAvgDelay} dní zpoždění` : "Včas",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `cashflow_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
  };

  const printReport = () => {
    window.print();
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="h-24 border border-gray-200"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split("T")[0];
      const dayInvoices = invoices.filter((inv) => inv.due_date === dateStr);

      const paid = dayInvoices.filter((inv) => inv.status === "paid").length;
      const overdue = dayInvoices.filter(
        (inv) => inv.status !== "paid" && new Date(inv.due_date) < new Date()
      ).length;
      const pending = dayInvoices.length - paid - overdue;

      days.push(
        <div
          key={day}
          className="h-24 border border-gray-200 p-2 hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <div className="text-sm font-medium text-gray-900">{day}</div>
          {dayInvoices.length > 0 && (
            <div className="mt-1 space-y-1">
              {paid > 0 && (
                <div className="text-xs bg-green-100 text-green-800 rounded px-1 py-0.5">
                  {paid} zaplaceno
                </div>
              )}
              {pending > 0 && (
                <div className="text-xs bg-blue-100 text-blue-800 rounded px-1 py-0.5">
                  {pending} čeká
                </div>
              )}
              {overdue > 0 && (
                <div className="text-xs bg-red-100 text-red-800 rounded px-1 py-0.5">
                  {overdue} po splatn.
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const metrics = calculateMetrics();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 print:space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Cash Flow</h1>
          <p className="text-gray-600 mt-1">Přehled očekávaných a přijatých plateb</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4" />
            Exportovat CSV
          </button>
          <button
            onClick={printReport}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Tisk
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <Calendar className="w-8 h-8 text-blue-600" />
            <span className="text-xs font-medium text-blue-600 bg-blue-200 px-2 py-1 rounded-full">
              Tento měsíc
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-blue-900 font-medium">Očekáváno</p>
            <p className="text-3xl font-bold text-blue-900">{formatCurrency(metrics.expected)}</p>
            <p className="text-sm text-blue-700">{metrics.expectedCount} faktur</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <span className="text-xs font-medium text-green-600 bg-green-200 px-2 py-1 rounded-full">
              Přijato
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-green-900 font-medium">Tento měsíc</p>
            <p className="text-3xl font-bold text-green-900">{formatCurrency(metrics.received)}</p>
            <p className="text-sm text-green-700">{metrics.receivedPercent}% splněno</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6 border border-red-200">
          <div className="flex items-center justify-between mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
            <span className="text-xs font-medium text-red-600 bg-red-200 px-2 py-1 rounded-full">
              Upozornění
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-red-900 font-medium">Po splatnosti</p>
            <p className="text-3xl font-bold text-red-900">{formatCurrency(metrics.overdueAmount)}</p>
            <p className="text-sm text-red-700">{metrics.overdueCount} faktur</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 border border-orange-200">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-orange-600" />
            <span className="text-xs font-medium text-orange-600 bg-orange-200 px-2 py-1 rounded-full">
              Prognóza
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-orange-900 font-medium">Příští měsíc</p>
            <p className="text-3xl font-bold text-orange-900">{formatCurrency(metrics.forecast)}</p>
            <p className="text-sm text-orange-700">{metrics.forecastCount} faktur</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6 print:hidden">
          <h2 className="text-xl font-semibold text-gray-900">Graf Cash Flow</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setPeriod("week")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                period === "week"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Týden
            </button>
            <button
              onClick={() => setPeriod("month")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                period === "month"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Měsíc
            </button>
            <button
              onClick={() => setPeriod("quarter")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                period === "quarter"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Čtvrtletí
            </button>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={400}>
          <ComposedChart data={cashFlowData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" stroke="#6b7280" tick={{ fontSize: 12 }} />
            <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Legend />
            <Bar dataKey="received" fill="#10b981" name="Jednotlivé platby" radius={[4, 4, 0, 0]} />
            <Line
              type="monotone"
              dataKey="cumulative"
              stroke="#16a34a"
              strokeWidth={3}
              name="Kumulativní příjmy"
              dot={{ fill: "#16a34a", r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="expected"
              stroke="#3b82f6"
              strokeWidth={3}
              strokeDasharray="5 5"
              name="Očekávané příjmy"
              dot={{ fill: "#3b82f6", r: 4 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6 print:hidden">
          <h2 className="text-xl font-semibold text-gray-900">Očekávané platby</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === "all"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Všechny
            </button>
            <button
              onClick={() => setFilter("this_week")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === "this_week"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Tento týden
            </button>
            <button
              onClick={() => setFilter("this_month")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === "this_month"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Tento měsíc
            </button>
            <button
              onClick={() => setFilter("overdue")}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === "overdue"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Po splatnosti
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-900">Splatnost</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-900">Klient</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-900">
                  Číslo faktury
                </th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-900">Částka</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-900">Stav</th>
                <th className="text-center py-3 px-4 text-sm font-semibold text-gray-900">
                  Dní do/po splatnosti
                </th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-900">Prognóza</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {getFilteredExpectations().map((exp) => (
                <tr
                  key={exp.invoice.id}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => onNavigate({ page: "detail", id: exp.invoice.id })}
                >
                  <td className="py-3 px-4 text-sm text-gray-900">
                    {formatDate(exp.invoice.due_date)}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-900">{exp.invoice.client_name}</td>
                  <td className="py-3 px-4 text-sm text-gray-600">{exp.invoice.invoice_number}</td>
                  <td className="py-3 px-4 text-sm text-gray-900 text-right font-medium">
                    {formatCurrency(exp.invoice.total)}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {exp.invoice.status === "paid" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                        <CheckCircle className="w-3 h-3" />
                        Zaplaceno
                      </span>
                    ) : exp.isOverdue ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                        <AlertCircle className="w-3 h-3" />
                        Po splatnosti
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                        <Clock className="w-3 h-3" />
                        Čeká
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`text-sm font-medium ${
                        exp.isOverdue ? "text-red-600" : "text-gray-900"
                      }`}
                    >
                      {exp.isOverdue ? Math.abs(exp.daysUntilDue) : exp.daysUntilDue}{" "}
                      {exp.isOverdue ? "po" : "do"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600">
                    {exp.clientAvgDelay > 0 ? (
                      <span className="text-orange-600">~{exp.clientAvgDelay} dní zpoždění</span>
                    ) : exp.clientAvgDelay < 0 ? (
                      <span className="text-green-600">Platí předčasně</span>
                    ) : (
                      <span className="text-gray-500">Platí včas</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {getFilteredExpectations().length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">Žádné faktury k zobrazení</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 print:break-before-page">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Kalendářový pohled</h2>
          <div className="flex items-center gap-4 print:hidden">
            <button
              onClick={() =>
                setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))
              }
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <span className="text-lg font-semibold text-gray-900">
              {currentMonth.toLocaleDateString("cs-CZ", { month: "long", year: "numeric" })}
            </span>
            <button
              onClick={() =>
                setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))
              }
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-0">
          {["Po", "Út", "St", "Čt", "Pá", "So", "Ne"].map((day) => (
            <div
              key={day}
              className="text-center py-3 text-sm font-semibold text-gray-700 bg-gray-50 border border-gray-200"
            >
              {day}
            </div>
          ))}
          {renderCalendar()}
        </div>

        <div className="flex items-center gap-6 mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-100 border border-green-200 rounded"></div>
            <span className="text-sm text-gray-600">Zaplaceno</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-100 border border-blue-200 rounded"></div>
            <span className="text-sm text-gray-600">Čeká</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-100 border border-red-200 rounded"></div>
            <span className="text-sm text-gray-600">Po splatnosti</span>
          </div>
        </div>
      </div>
    </div>
  );
}
