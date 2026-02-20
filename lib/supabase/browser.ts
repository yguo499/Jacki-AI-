import { getSupabaseAnonKey, getSupabaseSchema, getSupabaseUrl } from "./config";

export async function browserSupabaseSelect<TRow>(
  table: string,
  query: Record<string, string | number | boolean | undefined> = {},
): Promise<TRow[]> {
  const normalizedTable = table.replace(/^\/+/, "");
  const url = new URL(`/rest/v1/${normalizedTable}`, getSupabaseUrl());

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    url.searchParams.set(key, String(value));
  }

  const anonKey = getSupabaseAnonKey();
  const response = await fetch(url, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      Accept: "application/json",
      "Accept-Profile": getSupabaseSchema(),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Supabase browser select failed");
  }

  return (await response.json()) as TRow[];
}
