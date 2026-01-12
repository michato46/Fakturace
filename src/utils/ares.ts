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

export const validateIco = (ico: string): boolean => {
  const cleanedICO = ico.replace(/\s/g, '');
  if (!/^\d{8}$/.test(cleanedICO)) return false;

  const weights = [8, 7, 6, 5, 4, 3, 2];
  let sum = 0;

  for (let i = 0; i < 7; i++) {
    sum += parseInt(cleanedICO[i]) * weights[i];
  }

  const remainder = sum % 11;
  let checkDigit: number;

  if (remainder === 0) checkDigit = 1;
  else if (remainder === 1) checkDigit = 0;
  else checkDigit = 11 - remainder;

  return parseInt(cleanedICO[7]) === checkDigit;
};

export async function fetchAresData(ico: string): Promise<AresData | null> {
  const cleanedICO = ico.replace(/\s/g, '');

  if (!/^\d{8}$/.test(cleanedICO)) {
    throw new Error('IČO musí obsahovat 8 číslic');
  }

  if (!validateIco(cleanedICO)) {
    throw new Error('Neplatné IČO - kontrolní součet nesedí');
  }

  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Chybí konfigurace Supabase');
    }

    const response = await fetch(`${supabaseUrl}/functions/v1/ares-lookup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({ ico: cleanedICO }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error || 'Chyba při načítání dat z ARES';
      throw new Error(errorMessage);
    }

    const data = await response.json();

    return {
      name: data.name || '',
      ico: data.ico || cleanedICO,
      dic: data.dic || null,
      street: data.street || '',
      city: data.city || '',
      zip: data.zip || '',
      pravniForma: data.pravniForma || null,
      datumVzniku: data.datumVzniku || null
    };
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Nepodařilo se načíst data z ARES');
  }
}
