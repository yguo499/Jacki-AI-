import "server-only";

import { serverSupabase } from "../supabase/server";
import type {
  DocumentInsert,
  DocumentRow,
  DocumentUpdate,
} from "../supabase/types";

const TABLE = "documents";

export async function listDocuments(limit = 50): Promise<DocumentRow[]> {
  return serverSupabase.select<DocumentRow>(TABLE, {
    select: "id,title,content,created_at,updated_at",
    order: "updated_at.desc",
    limit,
  });
}

export async function getDocumentById(id: string): Promise<DocumentRow | null> {
  const rows = await serverSupabase.select<DocumentRow>(TABLE, {
    select: "id,title,content,created_at,updated_at",
    id: `eq.${id}`,
    limit: 1,
  });

  return rows[0] ?? null;
}

export async function createDocument(input: DocumentInsert): Promise<DocumentRow> {
  const rows = await serverSupabase.insert<DocumentRow, DocumentInsert>(
    TABLE,
    input,
  );

  if (!rows[0]) {
    throw new Error("Failed to create document");
  }

  return rows[0];
}

export async function updateDocument(
  id: string,
  input: DocumentUpdate,
): Promise<DocumentRow | null> {
  const rows = await serverSupabase.update<DocumentRow, DocumentUpdate>(
    TABLE,
    input,
    { id: `eq.${id}` },
  );

  return rows[0] ?? null;
}

export async function deleteDocument(id: string): Promise<void> {
  await serverSupabase.remove(TABLE, { id: `eq.${id}` });
}
