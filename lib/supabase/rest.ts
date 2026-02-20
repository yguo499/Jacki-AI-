import {
  getSupabaseAnonKey,
  getSupabaseSchema,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from "./config";

export type SupabaseHttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

export type SupabaseRestOptions<TBody = unknown> = {
  path: string;
  method?: SupabaseHttpMethod;
  query?: Record<string, string | number | boolean | undefined>;
  body?: TBody;
  useServiceRole?: boolean;
  headers?: Record<string, string>;
};

export class SupabaseRestError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "SupabaseRestError";
    this.status = status;
    this.details = details;
  }
}

function toUrl(path: string, query?: SupabaseRestOptions["query"]): URL {
  const normalizedPath = path.replace(/^\/+/, "");
  const url = new URL(`/rest/v1/${normalizedPath}`, getSupabaseUrl());

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url;
}

function parseMaybeJson(value: string): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export async function supabaseRestRequest<TResponse, TBody = unknown>(
  options: SupabaseRestOptions<TBody>,
): Promise<TResponse> {
  const {
    path,
    method = "GET",
    query,
    body,
    useServiceRole = false,
    headers,
  } = options;

  const token = useServiceRole
    ? getSupabaseServiceRoleKey()
    : getSupabaseAnonKey();

  const url = toUrl(path, query);
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: {
      apikey: token,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      Prefer: "return=representation",
      "Accept-Profile": getSupabaseSchema(),
      "Content-Profile": getSupabaseSchema(),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const raw = await response.text();
  const parsed = parseMaybeJson(raw);

  if (!response.ok) {
    const message =
      typeof parsed === "object" && parsed !== null && "message" in parsed
        ? String((parsed as { message?: unknown }).message ?? "")
        : "Supabase REST request failed";

    throw new SupabaseRestError(message || "Supabase REST request failed", response.status, parsed);
  }

  return parsed as TResponse;
}
