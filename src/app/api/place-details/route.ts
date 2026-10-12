import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { name, type, location } = await req.json();

    if (!name) {
      return new Response(JSON.stringify({ error: "Missing name" }), { status: 400 });
    }

    let description = "";
    let images: string[] = [];

    // 1. Fetch real description using Gemini (with model & key fallback)
    try {
      const keys = [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_FALLBACK].filter(Boolean) as string[];
      const models = ["gemini-2.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.0-flash"];
      const prompt = `Write a vivid, engaging 2-paragraph travel guide description for "${name}" located near ${location || 'the city'}. It is a ${type}. Focus on why a tourist would want to visit or stay here, its atmosphere, and key highlights. Do not include greetings or conversational filler.`;
      
      let gotDesc = false;
      for (const model of models) {
        if (gotDesc) break;
        for (const key of keys) {
          try {
            const ai = new GoogleGenAI({ apiKey: key });
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: { temperature: 0.7 }
            });
            if (response.text?.trim()) {
              description = response.text.trim();
              gotDesc = true;
              break;
            }
          } catch {
            // try next model / key
          }
        }
      }
      if (!description) {
        description = `${name} is a renowned ${type} offering an unforgettable experience for travelers. It is highly rated for its atmosphere and exceptional service.`;
      }
    } catch (e) {
      console.error("Failed to generate description:", e);
      description = `${name} is a renowned ${type} offering an unforgettable experience for travelers. It is highly rated for its atmosphere and exceptional service.`;
    }

    // 2. Fetch real images using SerpApi — separate logic for hotels vs venues
    try {
      const serpApiKey = process.env.SERPAPI_API_KEY;
      if (serpApiKey) {
        // Hotels: search for the actual property photos (exterior, lobby, rooms)
        // Venues: search for scenic landmark / travel photography
        const query = type === 'hotel'
          ? encodeURIComponent(`"${name}" hotel ${location || ''} exterior lobby rooms`)
          : encodeURIComponent(`${name} ${location || ''} scenic landmark landscape travel photography`);
        const url = `https://serpapi.com/search.json?engine=google_images&q=${query}&api_key=${serpApiKey}`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.images_results && data.images_results.length > 0) {
          // For hotels: filter out generic scenic/landscape images, prefer actual hotel photos
          const filtered = type === 'hotel'
            ? data.images_results.filter((img: any) => {
                const src = (img.original || '').toLowerCase();
                const title = (img.title || '').toLowerCase();
                // Reject images that are clearly scenic landscapes, not hotel photos
                const isScenic = /landscape|landmark|skyline|aerial.view|panoram/i.test(title) && !/hotel|resort|room|suite|lobby/i.test(title);
                // Reject SVGs and tiny thumbnails
                const isBadFormat = src.endsWith('.svg') || src.includes('coat_of_arms') || src.includes('flag_of');
                return !isScenic && !isBadFormat;
              })
            : data.images_results;
          
          const results = filtered.length >= 4 ? filtered : data.images_results;
          images = results.slice(0, 6).map((img: any) => img.original);
        }
      }
    } catch (e) {
      console.error("Failed to fetch images:", e);
    }

    return new Response(JSON.stringify({ description, images }), {
      headers: { "Content-Type": "application/json" }
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
