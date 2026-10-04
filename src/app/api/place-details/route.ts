import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { name, type, location } = await req.json();

    if (!name) {
      return new Response(JSON.stringify({ error: "Missing name" }), { status: 400 });
    }

    let description = "";
    let images: string[] = [];

    // 1. Fetch real description using Gemini
    try {
      const geminiKey = process.env.GEMINI_API_KEY;
      if (geminiKey) {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const prompt = `Write a vivid, engaging 2-paragraph travel guide description for "${name}" located near ${location || 'the city'}. It is a ${type}. Focus on why a tourist would want to visit or stay here, its atmosphere, and key highlights. Do not include greetings or conversational filler.`;
        
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: { temperature: 0.7 }
        });
        description = response.text || "";
      }
    } catch (e) {
      console.error("Failed to generate description:", e);
      description = `${name} is a renowned ${type} offering an unforgettable experience for travelers. It is highly rated for its atmosphere and exceptional service.`;
    }

    // 2. Fetch real images using SerpApi
    try {
      const serpApiKey = process.env.SERPAPI_API_KEY;
      if (serpApiKey) {
        const query = encodeURIComponent(`${name} ${location || ''} ${type === 'hotel' ? 'hotel interior exterior' : 'landmark tourist'}`);
        const url = `https://serpapi.com/search.json?engine=google_images&q=${query}&api_key=${serpApiKey}&num=5`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.images_results && data.images_results.length > 0) {
          images = data.images_results.slice(0, 4).map((img: any) => img.original);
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
