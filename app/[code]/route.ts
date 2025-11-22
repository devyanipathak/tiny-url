// app/[code]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params; // 👈 await params

  if (code === "code" || code === "healthz" || code === "api") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { rows } = await query<{ target_url: string }>(
    `SELECT target_url
     FROM links
     WHERE code = $1`,
    [code]
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const targetUrl = rows[0].target_url;

  // fire-and-forget update
  query(
    `UPDATE links
       SET total_clicks = total_clicks + 1,
           last_clicked_at = NOW()
       WHERE code = $1`,
    [code]
  ).catch((err) => console.error("Failed to increment click", err));

  return NextResponse.redirect(targetUrl, 302);
}
