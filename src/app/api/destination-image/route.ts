import { NextResponse } from "next/server"
import { getCuratedScenicDestinationImage, isScenicTravelImage, SCENIC_DESTINATION_MAP } from "@/lib/utils/destination-images"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const city = searchParams.get("city") || ""

  if (!city) {
    return NextResponse.json({ imageUrl: getCuratedScenicDestinationImage("") })
  }

  const clean = city.trim().toLowerCase()

  // 1. Check curated high-resolution photography map first (instant, guaranteed breathtaking)
  for (const [key, url] of Object.entries(SCENIC_DESTINATION_MAP)) {
    if (clean.includes(key) || key.includes(clean)) {
      return NextResponse.json({ imageUrl: url })
    }
  }

  // 2. Fetch live scenic photography using SerpApi Google Images
  const apiKey = process.env.SERPAPI_API_KEY
  if (apiKey) {
    try {
      const q = encodeURIComponent(`${clean} scenic landmark landscape travel photography`)
      const serpUrl = `https://serpapi.com/search.json?engine=google_images&q=${q}&api_key=${apiKey}`
      const res = await fetch(serpUrl)
      if (res.ok) {
        const data = await res.json()
        const images = data.images_results || []
        for (const item of images) {
          const imgUrl = item.original || item.thumbnail
          if (imgUrl && isScenicTravelImage(imgUrl)) {
            return NextResponse.json({ imageUrl: imgUrl })
          }
        }
      }
    } catch (e) {
      console.warn("[destination-image] SerpApi image search failed:", e)
    }
  }

  // 3. Fallback to curated scenic travel collection
  return NextResponse.json({ imageUrl: getCuratedScenicDestinationImage(city) })
}
