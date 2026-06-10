-- ============================================================================
-- ExportOps AI — Phase 3: AI extraction + human review
-- Run in: Supabase Dashboard → SQL Editor → New Query → Run. Safe to re-run.
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. extracted_fields
-- ----------------------------------------------------------------------------
create table if not exists public.extracted_fields (
  id                     uuid primary key default uuid_generate_v4(),
  user_id                uuid not null references auth.users(id) on delete cascade,
  company_id             uuid not null references public.companies(id) on delete cascade,
  shipment_id            uuid not null references public.shipments(id) on delete cascade,
  extraction_json        jsonb not null,
  missing_fields         jsonb not null default '[]'::jsonb,
  risk_fields            jsonb not null default '[]'::jsonb,
  confidence_notes       jsonb not null default '[]'::jsonb,
  extraction_mode        text not null default 'mock',
  model_name             text,
  human_review_required  boolean not null default true,
  created_at             timestamptz not null default now()
);
alter table public.extracted_fields enable row level security;
drop policy if exists "extracted_fields_own_all" on public.extracted_fields;
create policy "extracted_fields_own_all" on public.extracted_fields
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists extracted_fields_shipment_idx on public.extracted_fields(shipment_id);
create index if not exists extracted_fields_user_idx     on public.extracted_fields(user_id);

-- ----------------------------------------------------------------------------
-- 2. reviewed_fields
-- ----------------------------------------------------------------------------
create table if not exists public.reviewed_fields (
  id                    uuid primary key default uuid_generate_v4(),
  user_id               uuid not null references auth.users(id) on delete cascade,
  company_id            uuid not null references public.companies(id) on delete cascade,
  shipment_id           uuid not null references public.shipments(id) on delete cascade,
  reviewed_json         jsonb not null,
  validation_errors     jsonb not null default '[]'::jsonb,
  validation_warnings   jsonb not null default '[]'::jsonb,
  reviewed_at           timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique(shipment_id)
);
alter table public.reviewed_fields enable row level security;
drop policy if exists "reviewed_fields_own_all" on public.reviewed_fields;
create policy "reviewed_fields_own_all" on public.reviewed_fields
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists reviewed_fields_user_idx on public.reviewed_fields(user_id);

drop trigger if exists trg_reviewed_fields_updated on public.reviewed_fields;
create trigger trg_reviewed_fields_updated before update on public.reviewed_fields
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. ai_logs
-- ----------------------------------------------------------------------------
create table if not exists public.ai_logs (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid references auth.users(id) on delete cascade,
  company_id      uuid references public.companies(id) on delete cascade,
  shipment_id     uuid references public.shipments(id) on delete cascade,
  task_type       text,
  model_name      text,
  success         boolean not null default true,
  error_message   text,
  input_summary   text,
  output_summary  text,
  created_at      timestamptz not null default now()
);
alter table public.ai_logs enable row level security;
drop policy if exists "ai_logs_own_all" on public.ai_logs;
create policy "ai_logs_own_all" on public.ai_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists ai_logs_user_idx     on public.ai_logs(user_id);
create index if not exists ai_logs_shipment_idx on public.ai_logs(shipment_id);

-- ----------------------------------------------------------------------------
-- 4. Reload PostgREST schema cache
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
