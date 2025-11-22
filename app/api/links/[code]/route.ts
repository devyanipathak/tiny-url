// app/api/links/[code]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params; // 👈 THIS is the important change

  const { rows } = await query(
    `SELECT code, target_url, total_clicks, last_clicked_at, created_at
     FROM links
     WHERE code = $1`,
    [code]
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(rows[0], { status: 200 });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params; // 👈 same here

  const { rows } = await query<{ code: string }>(
    `DELETE FROM links WHERE code = $1 RETURNING code`,
    [code]
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
