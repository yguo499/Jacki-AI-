export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DocumentRow = {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type DocumentInsert = {
  title: string;
  content: string;
};

export type DocumentUpdate = Partial<Pick<DocumentRow, "title" | "content">>;
