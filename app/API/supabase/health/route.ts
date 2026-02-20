import { NextResponse } from "next/server";

import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/config";

export async function GET() {
  try {
    const url = getSupabaseUrl();
    const anonKey = getSupabaseAnonKey();

    const response = await fetch(new URL("/auth/v1/settings", url), {
      method: "GET",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      cache: "no-store",
    });

    const payload = await response.text();

    return NextResponse.json({
      ok: response.ok,
      status: response.status,
      url,
      payloadPreview: payload.slice(0, 300),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
