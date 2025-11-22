// app/api/links/route.ts
import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { validateUrl, validateCode, generateUniqueCode } from "@/lib/links";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = (body.url || "").trim();
    let code = (body.code || "").trim() || "";

    if (!validateUrl(url)) {
      return NextResponse.json(
        { error: "Invalid URL. Must be a valid http(s) URL." },
        { status: 400 }
      );
    }

    if (code) {
      if (!validateCode(code)) {
        return NextResponse.json(
          { error: "Code must match [A-Za-z0-9]{6,8}." },
          { status: 400 }
        );
      }
    } else {
      code = await generateUniqueCode();
    }

    try {
      const { rows } = await query(
        `INSERT INTO links (code, target_url)
         VALUES ($1, $2)
         RETURNING code, target_url, total_clicks, last_clicked_at, created_at`,
        [code, url]
      );

      return NextResponse.json(rows[0], { status: 201 });
    } catch (err: any) {
      // unique violation
      if (err.code === "23505") {
        return NextResponse.json(
          { error: "Code already exists" },
          { status: 409 }
        );
      }
      console.error("POST /api/links error", err);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  } catch (err) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}

export async function GET() {
  try {
    const { rows } = await query(
      `SELECT code, target_url, total_clicks, last_clicked_at, created_at
       FROM links
       ORDER BY created_at DESC`
    );
    return NextResponse.json(rows, { status: 200 });
  } catch (err) {
    console.error("GET /api/links error", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
