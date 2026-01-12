import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, FileText, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Client } from '../types/database';

interface ClientListProps {
  onNavigate: (route: { page: 'clientForm'; clientId?: string } | { page: 'new'; clientId?: string }) => void;
  onSuccess: (message: string) => void;
}

export default function ClientList({ onNavigate, onSuccess }: ClientListProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<keyof Client>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [invoiceCounts, setInvoiceCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    filterAndSortClients();
  }, [clients, searchQuery, sortField, sortDirection]);

  const loadClients = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;

      setClients(data || []);

      if (data) {
        const counts: Record<string, number> = {};
        for (const client of data) {
          const { count } = await supabase
            .from('invoices')
            .select('*', { count: 'exact', head: true })
            .eq('client_ico', client.ico);
          counts[client.id] = count || 0;
        }
        setInvoiceCounts(counts);
      }
    } catch (error) {
      console.error('Error loading clients:', error);
      onSuccess('Chyba při načítání klientů');
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortClients = () => {
    let filtered = [...clients];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (client) =>
          client.name.toLowerCase().includes(query) ||
          client.ico.includes(query) ||
          client.city.toLowerCase().includes(query)
      );
    }

    filtered.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];

      if (aValue === null) return 1;
      if (bValue === null) return -1;

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc'
          ? aValue.localeCompare(bValue, 'cs')
          : bValue.localeCompare(aValue, 'cs');
      }

      return 0;
    });

    setFilteredClients(filtered);
  };

  const handleSort = (field: keyof Client) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleDelete = async (clientId: string) => {
    if (!confirm('Opravdu chcete smazat tohoto klienta?')) {
      return;
    }

    try {
      const { error } = await supabase.from('clients').delete().eq('id', clientId);

      if (error) throw error;

      setClients(clients.filter((c) => c.id !== clientId));
      onSuccess('Klient byl úspěšně smazán');
    } catch (error) {
      console.error('Error deleting client:', error);
      onSuccess('Chyba při mazání klienta');
    }
  };

  const handleUseInInvoice = (clientId: string) => {
    onNavigate({ page: 'new', clientId });
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Klienti</h1>
          <button
            onClick={() => onNavigate({ page: 'clientForm' })}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
          >
            <Plus className="w-5 h-5" />
            Nový klient
          </button>
        </div>

        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hledat podle názvu, IČO nebo města..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {filteredClients.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {searchQuery ? 'Žádní klienti nenalezeni' : 'Zatím nemáte žádné klienty'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => onNavigate({ page: 'clientForm' })}
                className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
              >
                Vytvořit prvního klienta
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th
                    onClick={() => handleSort('name')}
                    className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    Název {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    onClick={() => handleSort('ico')}
                    className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    IČO {sortField === 'ico' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th
                    onClick={() => handleSort('city')}
                    className="text-left py-3 px-4 font-semibold text-gray-700 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    Město {sortField === 'city' && (sortDirection === 'asc' ? '↑' : '↓')}
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-gray-700">Email</th>
                  <th className="text-center py-3 px-4 font-semibold text-gray-700">Faktur</th>
                  <th className="text-right py-3 px-4 font-semibold text-gray-700">Akce</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => (
                  <tr
                    key={client.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-gray-900">{client.name}</div>
                      <div className="text-sm text-gray-500">{client.street}</div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{client.ico}</td>
                    <td className="py-3 px-4">
                      <div className="text-gray-700">{client.city}</div>
                      <div className="text-sm text-gray-500">{client.zip}</div>
                    </td>
                    <td className="py-3 px-4 text-gray-700">{client.email || '-'}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        {invoiceCounts[client.id] || 0}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleUseInInvoice(client.id)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded-md transition-colors"
                          title="Použít ve faktuře"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onNavigate({ page: 'clientForm', clientId: client.id })}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Upravit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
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

        <div className="mt-6 text-sm text-gray-600">
          Celkem klientů: {filteredClients.length}
          {searchQuery && ` (filtrováno z ${clients.length})`}
        </div>
      </div>
    </div>
  );
}
