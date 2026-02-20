# Supabase Integration Scaffold

This project now includes a clean Supabase structure without modifying existing editor/UI files.

## New structure

- `lib/supabase/config.ts`
- `lib/supabase/rest.ts`
- `lib/supabase/server.ts`
- `lib/supabase/browser.ts`
- `lib/supabase/types.ts`
- `lib/repositories/documentRepository.ts`
- `app/api/supabase/health/route.ts`
- `app/api/supabase/documents/route.ts`
- `app/api/supabase/documents/[id]/route.ts`
- `.env.supabase.example`

## Environment variables

Copy values into your actual `.env.local` when ready:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_DB_SCHEMA` (optional, defaults to `public`)

## Suggested table

The scaffold assumes a `documents` table:

- `id uuid primary key default gen_random_uuid()`
- `title text not null`
- `content text not null default ''`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

## What is not wired yet

- Existing editor components are not yet calling `/api/supabase/documents`.
- Existing API routes are unchanged.
- Package dependencies are unchanged.

This keeps your current app behavior untouched while providing production-style data access layers for the next step.
