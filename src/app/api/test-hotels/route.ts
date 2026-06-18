import { NextResponse } from "next/server";
import { fetchHotels } from "@/lib/api/hotels";

export async function GET(request: Request) {
  // Get destination from URL query parameters, default to "Goa"
  const { searchParams } = new URL(request.url);
  const destination = searchParams.get("destination") || "Goa";
  
  try {
    // Call our fetcher with dummy dates to test the logic
    const data = await fetchHotels({
      destination: destination,
      checkInDate: "2026-10-01",
      checkOutDate: "2026-10-05",
      adults: 2,
      rooms: 1,
    });
    
    return NextResponse.json({ success: true, count: data.length, data });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
