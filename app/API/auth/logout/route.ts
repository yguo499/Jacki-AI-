import { NextResponse } from "next/server";

import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/config";

type LogoutResponse = {
  error_description?: string;
  msg?: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const accessToken =
      typeof body?.accessToken === "string" ? body.accessToken : "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "accessToken is required" },
        { status: 400 },
      );
    }

    const url = new URL("/auth/v1/logout", getSupabaseUrl());
    const anonKey = getSupabaseAnonKey();

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => ({}))) as LogoutResponse;

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            payload.error_description ?? payload.msg ?? "Supabase logout failed",
        },
        { status: response.status },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
