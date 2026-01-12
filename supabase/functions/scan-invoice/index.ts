import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Anthropic from "npm:@anthropic-ai/sdk@0.32.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { image, mimeType } = await req.json();

    console.log("Processing invoice scan request", {
      hasImage: !!image,
      mimeType: mimeType,
      imageLength: image?.length || 0,
    });

    if (!image) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Chybí obrázek faktury",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (!mimeType || !mimeType.match(/^image\/(jpeg|jpg|png)$/)) {
      console.warn("Unsupported mime type:", mimeType);
      return new Response(
        JSON.stringify({
          success: false,
          error: "Nepodporovaný formát souboru. Použijte JPG nebo PNG.",
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      console.error("ANTHROPIC_API_KEY is not set");
      return new Response(
        JSON.stringify({
          success: false,
          error: "API klíč není nastaven. Kontaktujte administrátora.",
        }),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const anthropic = new Anthropic({
      apiKey: apiKey,
    });

    console.log("Calling Claude API...");

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType,
                data: image,
              },
            },
            {
              type: "text",
              text: `Analyzuj tuto českou fakturu a extrahuj všechna data.

VRAŤ POUZE PLATNÝ JSON BEZ MARKDOWN ZNAČEK (\`\`\`json apod.):
{
  "dodavatel": {
    "nazev": "název firmy dodavatele",
    "ico": "12345678 nebo null",
    "dic": "CZ12345678 nebo null",
    "adresa": "celá adresa dodavatele"
  },
  "odberatel": {
    "nazev": "název firmy nebo jméno odběratele",
    "ico": "12345678 nebo null",
    "dic": "CZ12345678 nebo null",
    "adresa": "celá adresa odběratele",
    "email": "email nebo null"
  },
  "faktura": {
    "cislo": "číslo faktury",
    "datum_vystaveni": "YYYY-MM-DD",
    "datum_splatnosti": "YYYY-MM-DD",
    "variabilni_symbol": "variabilní symbol nebo null"
  },
  "polozky": [
    {
      "nazev": "popis položky/služby",
      "mnozstvi": 1,
      "jednotka": "ks/hod/m²/den",
      "cena_za_jednotku": 1000,
      "sazba_dph": 21
    }
  ]
}

Pravidla:
- Pokud údaj není viditelný, použij null
- Částky jako čísla bez mezer, bez měny (Kč)
- Datum vždy YYYY-MM-DD
- IČO jako 8 číslic bez mezer
- DIČ formát CZ + čísla
- Vrať POUZE JSON, žádný další text!`,
            },
          ],
        },
      ],
    });

    console.log("Claude API response received", {
      contentType: response.content[0]?.type,
      stopReason: response.stop_reason,
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Neočekávaný formát odpovědi z AI");
    }

    let jsonText = content.text.trim();
    console.log("Raw AI response:", jsonText.substring(0, 200));

    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    } else if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }

    const extractedData = JSON.parse(jsonText);

    if (!extractedData.odberatel && !extractedData.faktura) {
      throw new Error("Nepodařilo se rozpoznat fakturu na obrázku");
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: extractedData,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error processing invoice:", error);

    let errorMessage = "Chyba při zpracování faktury";

    if (error instanceof Anthropic.APIError) {
      if (error.status === 401) {
        errorMessage = "Neplatný API klíč";
      } else if (error.status === 429) {
        errorMessage = "Příliš mnoho požadavků. Zkuste to za chvíli.";
      } else {
        errorMessage = `API chyba: ${error.message}`;
      }
    } else if (error instanceof SyntaxError) {
      errorMessage = "Nepodařilo se zpracovat odpověď AI. Zkuste lepší kvalitu snímku.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
