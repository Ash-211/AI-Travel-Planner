import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getUserSearchHistory } from "@/lib/db/queries";

export async function GET() {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searches = await getUserSearchHistory(userId);
    return NextResponse.json({ searches });
  } catch (error) {
    console.error("[searches] Failed to fetch search history:", error);
    return NextResponse.json({ error: "Failed to fetch search history" }, { status: 500 });
  }
}
