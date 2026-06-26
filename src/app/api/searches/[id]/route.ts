import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getSearchById, deleteSearch } from "@/lib/db/queries";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    const { id } = await params;
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const search = await getSearchById(id, userId);
    if (!search) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ search });
  } catch (error) {
    console.error("[searches] Failed to fetch search:", error);
    return NextResponse.json({ error: "Failed to fetch search" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    const { id } = await params;
    
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const success = await deleteSearch(id, userId);
    if (!success) {
      return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[searches] Failed to delete search:", error);
    return NextResponse.json({ error: "Failed to delete search" }, { status: 500 });
  }
}
