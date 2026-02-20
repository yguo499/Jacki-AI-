import { NextResponse } from "next/server";

import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/config";

type LoginResponse = {
  access_token?: string;
  refresh_token?: string;
  user?: { id?: string; email?: string };
  error_description?: string;
  msg?: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "email and password are required" },
        { status: 400 },
      );
    }

    const url = new URL("/auth/v1/token?grant_type=password", getSupabaseUrl());
    const anonKey = getSupabaseAnonKey();

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => ({}))) as LoginResponse;

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            payload.error_description ?? payload.msg ?? "Supabase login failed",
        },
        { status: response.status },
      );
    }

    return NextResponse.json({
      user: payload.user ?? null,
      session: {
        access_token: payload.access_token,
        refresh_token: payload.refresh_token,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
