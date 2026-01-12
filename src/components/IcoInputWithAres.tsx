import { useState } from 'react';
import { Search, Loader2, CheckCircle } from 'lucide-react';
import { fetchAresData, validateIco } from '../utils/ares';

export interface AresData {
  name: string;
  ico: string;
  dic: string | null;
  street: string;
  city: string;
  zip: string;
  pravniForma?: string | null;
  datumVzniku?: string | null;
}

interface IcoInputWithAresProps {
  value: string;
  onChange: (ico: string) => void;
  onAresData: (data: AresData) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  className?: string;
}

export default function IcoInputWithAres({
  value,
  onChange,
  onAresData,
  label = 'IČO',
  placeholder = '12345678',
  disabled = false,
  required = false,
  error,
  className = '',
}: IcoInputWithAresProps) {
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleFetchAres = async () => {
    if (!value) {
      return;
    }

    const cleanedIco = value.replace(/\s/g, '');

    if (!/^\d{8}$/.test(cleanedIco)) {
      return;
    }

    if (!validateIco(cleanedIco)) {
      return;
    }

    setLoading(true);
    setVerified(false);

    try {
      const data = await fetchAresData(cleanedIco);
      if (data) {
        onAresData(data);
        setVerified(true);
      }
    } catch (err) {
      console.error('ARES error:', err);
      setVerified(false);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (newValue: string) => {
    const cleaned = newValue.replace(/\D/g, '').slice(0, 8);
    onChange(cleaned);
    setVerified(false);
  };

  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={placeholder}
            maxLength={8}
            disabled={disabled}
            className={`w-full px-3 py-2 pr-10 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              error ? 'border-red-500' : 'border-gray-300'
            } ${disabled ? 'bg-gray-50 text-gray-500' : ''}`}
          />
          {verified && (
            <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" />
          )}
        </div>
        <button
          type="button"
          onClick={handleFetchAres}
          disabled={value.length !== 8 || loading || disabled}
          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Načítám
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              ARES
            </>
          )}
        </button>
      </div>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      {verified && !error && (
        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
          <CheckCircle className="w-3 h-3" />
          Ověřeno v ARES
        </p>
      )}
    </div>
  );
}
