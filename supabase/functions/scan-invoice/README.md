# AI Invoice Scanning Function

Tato Edge Function zpracovává naskenované faktury pomocí Claude Vision API.

## Funkce

Funkce přijímá obrázek faktury (JPG, PNG nebo PDF) a pomocí Claude Sonnet 4 extrahuje:
- Údaje dodavatele (název, IČO, DIČ, adresa)
- Údaje odběratele (název, IČO, DIČ, adresa, email)
- Fakturační údaje (číslo faktury, datum vystavení, datum splatnosti, variabilní symbol)
- Položky faktury (název, množství, jednotka, cena za jednotku, sazba DPH)

## Konfigurace API klíče

Funkce vyžaduje API klíč z [Anthropic Console](https://console.anthropic.com/).

**DŮLEŽITÉ:** API klíč se nastavuje automaticky v Supabase Dashboard:

1. Získejte API klíč z [console.anthropic.com](https://console.anthropic.com/)
2. V Supabase Dashboard otevřete: **Edge Functions → scan-invoice → Secrets**
3. Přidejte secret:
   - Název: `ANTHROPIC_API_KEY`
   - Hodnota: váš API klíč (začíná `sk-ant-...`)

## API Endpoint

```
POST {SUPABASE_URL}/functions/v1/scan-invoice
```

### Request

```json
{
  "image": "base64_encoded_image_data",
  "mimeType": "image/jpeg"
}
```

Podporované formáty:
- `image/jpeg`
- `image/png`
- `application/pdf`

### Response (Success)

```json
{
  "success": true,
  "data": {
    "dodavatel": {
      "nazev": "ABC s.r.o.",
      "ico": "12345678",
      "dic": "CZ12345678",
      "adresa": "Hlavní 123, Praha 1, 110 00"
    },
    "odberatel": {
      "nazev": "XYZ s.r.o.",
      "ico": "87654321",
      "dic": "CZ87654321",
      "adresa": "Vedlejší 456, Brno, 602 00",
      "email": "info@xyz.cz"
    },
    "faktura": {
      "cislo": "2024001",
      "datum_vystaveni": "2024-01-15",
      "datum_splatnosti": "2024-01-29",
      "variabilni_symbol": "2024001"
    },
    "polozky": [
      {
        "nazev": "Vývoj webové aplikace",
        "mnozstvi": 40,
        "jednotka": "hod",
        "cena_za_jednotku": 1200,
        "sazba_dph": 21
      }
    ]
  }
}
```

### Response (Error)

```json
{
  "success": false,
  "error": "Popis chyby"
}
```

## Error Handling

Funkce rozpoznává tyto typy chyb:
- **401**: Neplatný API klíč
- **429**: Příliš mnoho požadavků
- **SyntaxError**: Špatná kvalita snímku, AI nedokázala rozpoznat JSON
- **General**: Obecná chyba při zpracování

## Model

Funkce používá model `claude-sonnet-4-20250514` s maximem 4096 tokenů pro odpověď.

## Tipy pro nejlepší výsledky

- Použijte dobře osvětlenou, ostrou fotografii
- Vyfotografujte celou fakturu narovnanou
- Zkontrolujte, že text je čitelný
- Podporované jazyky: primárně čeština
