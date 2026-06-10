-- ============================================================================
-- ExportOps AI — Phase 4: Document Generation + Checklist
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run. Safe to re-run.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. generated_documents  (one row per shipment per document_type)
-- ----------------------------------------------------------------------------
create table if not exists public.generated_documents (
  id                 uuid primary key default uuid_generate_v4(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  company_id         uuid not null references public.companies(id) on delete cascade,
  shipment_id        uuid not null references public.shipments(id) on delete cascade,
  document_type      text not null,
  title              text not null,
  content            text not null,
  content_json       jsonb not null default '{}'::jsonb,
  source_data_type   text not null default 'reviewed_fields',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (shipment_id, document_type)
);
alter table public.generated_documents enable row level security;
drop policy if exists "generated_documents_own_all" on public.generated_documents;
create policy "generated_documents_own_all" on public.generated_documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists generated_documents_shipment_idx on public.generated_documents(shipment_id);
create index if not exists generated_documents_user_idx     on public.generated_documents(user_id);

drop trigger if exists trg_generated_documents_updated on public.generated_documents;
create trigger trg_generated_documents_updated before update on public.generated_documents
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. compliance_checklists  (one row per shipment)
-- ----------------------------------------------------------------------------
create table if not exists public.compliance_checklists (
  id                 uuid primary key default uuid_generate_v4(),
  user_id            uuid not null references auth.users(id) on delete cascade,
  company_id         uuid not null references public.companies(id) on delete cascade,
  shipment_id        uuid not null references public.shipments(id) on delete cascade,
  checklist_json     jsonb not null,
  readiness_score    int  not null default 0,
  missing_fields     jsonb not null default '[]'::jsonb,
  risk_fields        jsonb not null default '[]'::jsonb,
  completed_fields   jsonb not null default '[]'::jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (shipment_id)
);
alter table public.compliance_checklists enable row level security;
drop policy if exists "compliance_checklists_own_all" on public.compliance_checklists;
create policy "compliance_checklists_own_all" on public.compliance_checklists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists compliance_checklists_user_idx on public.compliance_checklists(user_id);

drop trigger if exists trg_compliance_checklists_updated on public.compliance_checklists;
create trigger trg_compliance_checklists_updated before update on public.compliance_checklists
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Reload PostgREST schema cache
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
