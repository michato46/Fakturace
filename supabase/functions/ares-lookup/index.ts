import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AresResponse {
  ico: string;
  obchodniJmeno: string;
  dic?: string;
  sidlo?: {
    nazevUlice?: string;
    cisloDomovni?: number;
    cisloOrientacni?: number;
    nazevObce?: string;
    psc?: number;
  };
  pravniForma?: string;
  datumVzniku?: string;
}

const validateIco = (ico: string): boolean => {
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { ico } = await req.json();

    const cleanedICO = ico.replace(/\s/g, '');

    if (!/^\d{8}$/.test(cleanedICO)) {
      return new Response(
        JSON.stringify({ error: 'IČO musí obsahovat přesně 8 číslic' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (!validateIco(cleanedICO)) {
      return new Response(
        JSON.stringify({ error: 'Neplatné IČO - kontrolní součet nesedí' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const aresResponse = await fetch(
      `https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/${cleanedICO}`,
      {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      }
    );

    if (!aresResponse.ok) {
      if (aresResponse.status === 404) {
        return new Response(
          JSON.stringify({ error: 'Firma s tímto IČO nebyla nalezena v registru ARES' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }
      return new Response(
        JSON.stringify({ error: 'Chyba při komunikaci s ARES' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const data: AresResponse = await aresResponse.json();

    const sidlo = data.sidlo;
    let street = '';
    if (sidlo) {
      if (sidlo.nazevUlice) {
        street = sidlo.nazevUlice;
        if (sidlo.cisloDomovni) {
          street += ` ${sidlo.cisloDomovni}`;
          if (sidlo.cisloOrientacni) {
            street += `/${sidlo.cisloOrientacni}`;
          }
        }
      } else if (sidlo.nazevObce) {
        street = sidlo.nazevObce;
        if (sidlo.cisloDomovni) {
          street += ` ${sidlo.cisloDomovni}`;
        }
      }
    }

    const city = sidlo?.nazevObce || '';
    const zip = sidlo?.psc ? sidlo.psc.toString().replace(/(\d{3})(\d{2})/, '$1 $2') : '';

    const result = {
      name: data.obchodniJmeno || '',
      ico: cleanedICO,
      dic: data.dic || null,
      street: street.trim(),
      city,
      zip,
      pravniForma: data.pravniForma || null,
      datumVzniku: data.datumVzniku || null,
    };

    return new Response(
      JSON.stringify(result),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      }
    );

  } catch (error) {
    console.error('ARES lookup error:', error);
    return new Response(
      JSON.stringify({ error: 'Nepodařilo se načíst data z ARES' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});