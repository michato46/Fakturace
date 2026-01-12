import { useState, useEffect } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Client } from '../types/database';
import { validateICO, validateDIC, validateZIP, validatePhone } from '../utils/formatters';
import IcoInputWithAres from '../components/IcoInputWithAres';
import type { AresData } from '../components/IcoInputWithAres';

interface ClientFormProps {
  onNavigate: (route: { page: 'clients' }) => void;
  onSuccess: (message: string) => void;
  clientId?: string;
}

export default function ClientForm({ onNavigate, onSuccess, clientId }: ClientFormProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [ico, setIco] = useState('');
  const [dic, setDic] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (clientId) {
      loadClient();
    }
  }, [clientId]);

  const loadClient = async () => {
    if (!clientId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setName(data.name);
        setIco(data.ico);
        setDic(data.dic || '');
        setStreet(data.street);
        setCity(data.city);
        setZip(data.zip);
        setEmail(data.email || '');
        setPhone(data.phone || '');
        setNote(data.note || '');
      }
    } catch (error) {
      console.error('Error loading client:', error);
      onSuccess('Chyba při načítání klienta');
    } finally {
      setLoading(false);
    }
  };

  const handleAresData = (data: AresData) => {
    setName(data.name);
    setIco(data.ico);
    if (data.dic) setDic(data.dic);
    setStreet(data.street);
    setCity(data.city);
    setZip(data.zip);
    onSuccess('Údaje načteny z ARES');
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Název je povinný';
    }

    if (!ico.trim()) {
      newErrors.ico = 'IČO je povinné';
    } else if (!validateICO(ico)) {
      newErrors.ico = 'IČO musí obsahovat 8 číslic';
    }

    if (dic && !validateDIC(dic)) {
      newErrors.dic = 'DIČ musí být ve formátu CZ + 8-10 číslic';
    }

    if (!street.trim()) {
      newErrors.street = 'Ulice je povinná';
    }

    if (!city.trim()) {
      newErrors.city = 'Město je povinné';
    }

    if (!zip.trim()) {
      newErrors.zip = 'PSČ je povinné';
    } else if (!validateZIP(zip)) {
      newErrors.zip = 'PSČ musí obsahovat 5 číslic';
    }

    if (phone && !validatePhone(phone)) {
      newErrors.phone = 'Neplatné telefonní číslo';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      return;
    }

    setSaving(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Uživatel není přihlášen');

      const clientData = {
        user_id: user.id,
        name: name.trim(),
        ico: ico.trim(),
        dic: dic.trim() || null,
        street: street.trim(),
        city: city.trim(),
        zip: zip.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        note: note.trim() || null,
      };

      if (clientId) {
        const { error } = await supabase
          .from('clients')
          .update(clientData)
          .eq('id', clientId);

        if (error) throw error;
        onSuccess('Klient úspěšně aktualizován');
      } else {
        const { error } = await supabase
          .from('clients')
          .insert(clientData);

        if (error) {
          if (error.code === '23505') {
            setErrors({ ico: 'Klient s tímto IČO již existuje' });
            setSaving(false);
            return;
          }
          throw error;
        }
        onSuccess('Klient úspěšně vytvořen');
      }

      onNavigate({ page: 'clients' });
    } catch (error) {
      console.error('Error saving client:', error);
      onSuccess('Chyba při ukládání klienta');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="mb-6">
        <button
          onClick={() => onNavigate({ page: 'clients' })}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Zpět na seznam klientů
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          {clientId ? 'Upravit klienta' : 'Nový klient'}
        </h1>

        <div className="space-y-6">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Základní údaje</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Název firmy / Jméno *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Firma s.r.o."
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              <IcoInputWithAres
                value={ico}
                onChange={setIco}
                onAresData={handleAresData}
                label="IČO"
                required
                disabled={!!clientId}
                error={errors.ico}
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DIČ
                </label>
                <input
                  type="text"
                  value={dic}
                  onChange={(e) => setDic(e.target.value)}
                  placeholder="CZ12345678"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.dic ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.dic && (
                  <p className="mt-1 text-sm text-red-600">{errors.dic}</p>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Adresa</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ulice a č.p. *
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Hlavní 123"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.street ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.street && (
                  <p className="mt-1 text-sm text-red-600">{errors.street}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Město *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Praha"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.city ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.city && (
                  <p className="mt-1 text-sm text-red-600">{errors.city}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  PSČ *
                </label>
                <input
                  type="text"
                  value={zip}
                  onChange={(e) => setZip(e.target.value)}
                  placeholder="110 00"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.zip ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.zip && (
                  <p className="mt-1 text-sm text-red-600">{errors.zip}</p>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Kontaktní údaje</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="info@firma.cz"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+420 123 456 789"
                  className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.phone ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Interní poznámka
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  placeholder="Interní poznámka ke klientovi..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </section>

          <div className="flex justify-end gap-3 pt-6 border-t">
            <button
              onClick={() => onNavigate({ page: 'clients' })}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Zrušit
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Ukládám...' : 'Uložit klienta'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
