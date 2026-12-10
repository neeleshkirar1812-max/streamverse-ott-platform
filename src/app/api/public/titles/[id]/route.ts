import { NextResponse } from "next/server";
import { getTitleDetailByIdOrSlug } from "@/lib/catalog";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const detail = await getTitleDetailByIdOrSlug(id);

  if (!detail) {
    return NextResponse.json({ error: "Title not found" }, { status: 404 });
  }

  return NextResponse.json(detail);
}
