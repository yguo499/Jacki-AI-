import "server-only";

import { supabaseRestRequest } from "./rest";

export const serverSupabase = {
  select<TRow>(
    table: string,
    query: Record<string, string | number | boolean | undefined> = {},
  ) {
    return supabaseRestRequest<TRow[]>({
      path: table,
      method: "GET",
      query,
      useServiceRole: true,
    });
  },

  insert<TRow, TBody>(table: string, body: TBody) {
    return supabaseRestRequest<TRow[]>({
      path: table,
      method: "POST",
      body,
      useServiceRole: true,
    });
  },

  update<TRow, TBody>(
    table: string,
    body: TBody,
    query: Record<string, string | number | boolean | undefined>,
  ) {
    return supabaseRestRequest<TRow[]>({
      path: table,
      method: "PATCH",
      body,
      query,
      useServiceRole: true,
    });
  },

  remove(
    table: string,
    query: Record<string, string | number | boolean | undefined>,
  ) {
    return supabaseRestRequest<unknown[]>({
      path: table,
      method: "DELETE",
      query,
      useServiceRole: true,
    });
  },
};
