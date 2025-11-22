// lib/links.ts

import { query } from "./db";

const CODE_REGEX = /^[A-Za-z0-9]{6,8}$/;

export function validateUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateCode(code: string): boolean {
  return CODE_REGEX.test(code);
}

export async function generateUniqueCode(): Promise<string> {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

  function randomCode(length: number) {
    let out = "";
    for (let i = 0; i < length; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  // naive but fine for assignment
  while (true) {
    const candidate = randomCode(6);
    const { rows } = await query<{ code: string }>(
      "SELECT code FROM links WHERE code = $1",
      [candidate]
    );
    if (rows.length === 0) return candidate;
  }
}
