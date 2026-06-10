-- ============================================================================
-- ExportOps AI — Phase 2: Documents
-- Run this in: Supabase Dashboard → SQL Editor → New Query → Run
-- Safe to re-run.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. documents table
-- ----------------------------------------------------------------------------
create table if not exists public.documents (
  id                 uuid primary key default uuid_generate_v4(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  company_id         uuid not null references public.companies(id) on delete cascade,
  shipment_id        uuid not null references public.shipments(id) on delete cascade,
  document_type      text not null,
  original_filename  text not null,
  storage_path       text not null unique,
  mime_type          text,
  file_size          bigint,
  upload_status      text not null default 'uploaded',
  extracted_text     text,
  uploaded_at        timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

alter table public.documents enable row level security;

drop policy if exists "docs_own_all" on public.documents;
create policy "docs_own_all" on public.documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists documents_user_id_idx     on public.documents(user_id);
create index if not exists documents_shipment_id_idx on public.documents(shipment_id);
create index if not exists documents_company_id_idx  on public.documents(company_id);

-- reuse the set_updated_at() created in phase 1
drop trigger if exists trg_documents_updated on public.documents;
create trigger trg_documents_updated
  before update on public.documents
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Storage bucket (private)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('exportops-documents', 'exportops-documents', false)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 3. Storage RLS policies on storage.objects
--    Object path layout: user_id/company_id/shipment_id/document_type/filename
--    So (storage.foldername(name))[1] is always the owner's auth.uid().
-- ----------------------------------------------------------------------------
drop policy if exists "exportops_docs_select_own" on storage.objects;
drop policy if exists "exportops_docs_insert_own" on storage.objects;
drop policy if exists "exportops_docs_update_own" on storage.objects;
drop policy if exists "exportops_docs_delete_own" on storage.objects;

create policy "exportops_docs_select_own" on storage.objects
  for select using (
    bucket_id = 'exportops-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "exportops_docs_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'exportops-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "exportops_docs_update_own" on storage.objects
  for update using (
    bucket_id = 'exportops-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "exportops_docs_delete_own" on storage.objects
  for delete using (
    bucket_id = 'exportops-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 4. Reload PostgREST schema cache so the new table/columns are visible.
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
