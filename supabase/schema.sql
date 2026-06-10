-- ============================================================================
-- ExportOps AI — Phase 1 schema
-- Run this entire script in: Supabase Dashboard → SQL Editor → New Query → Run
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE).
-- ============================================================================

create extension if not exists "uuid-ossp";

-- ============================================================================
-- 1. profiles  (1:1 with auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'user',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- ============================================================================
-- 2. companies  (exporter profile, one per user in Phase 1)
-- ============================================================================
create table if not exists public.companies (
  id                      uuid primary key default uuid_generate_v4(),
  user_id                 uuid not null references auth.users(id) on delete cascade,
  company_name            text not null,
  iec_number              text not null,
  gstin                   text,
  address                 text,
  city                    text,
  state                   text,
  country                 text default 'India',
  contact_person          text,
  email                   text not null,
  phone                   text not null,
  default_currency        text default 'USD',
  country_of_origin       text default 'India',
  export_product_category text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  unique(user_id)
);
alter table public.companies enable row level security;

drop policy if exists "companies_own_all" on public.companies;
create policy "companies_own_all" on public.companies
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 3. subscriptions  (plan + trial state)
-- ============================================================================
create table if not exists public.subscriptions (
  id                     uuid primary key default uuid_generate_v4(),
  user_id                uuid not null references auth.users(id) on delete cascade,
  plan_name              text not null default 'free_trial',
  status                 text not null default 'trialing',
  current_period_start   timestamptz,
  current_period_end     timestamptz,
  shipments_quota        int  not null default 3,
  documents_quota        int  not null default 10,
  shipments_used         int  not null default 0,
  documents_used         int  not null default 0,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  unique(user_id)
);
alter table public.subscriptions enable row level security;

drop policy if exists "subs_own_all" on public.subscriptions;
create policy "subs_own_all" on public.subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 4. shipments
-- ============================================================================
create table if not exists public.shipments (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid not null references auth.users(id) on delete cascade,
  company_id          uuid references public.companies(id) on delete set null,
  shipment_name       text not null,
  buyer_name          text,
  buyer_address       text,
  buyer_country       text,
  invoice_number      text,
  invoice_date        date,
  shipment_date       date,
  incoterms           text,
  currency            text default 'USD',
  port_of_loading     text,
  port_of_discharge   text,
  status              text not null default 'Draft',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
alter table public.shipments enable row level security;

drop policy if exists "shipments_own_all" on public.shipments;
create policy "shipments_own_all" on public.shipments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists shipments_user_id_idx on public.shipments(user_id);
create index if not exists shipments_status_idx on public.shipments(status);

-- ============================================================================
-- 5. usage_events  (for usage meters)
-- ============================================================================
create table if not exists public.usage_events (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  event_type   text not null,
  shipment_id  uuid references public.shipments(id) on delete set null,
  metadata     jsonb default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
alter table public.usage_events enable row level security;

drop policy if exists "usage_own_all" on public.usage_events;
create policy "usage_own_all" on public.usage_events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists usage_events_user_id_idx on public.usage_events(user_id);

-- ============================================================================
-- 6. audit_logs
-- ============================================================================
create table if not exists public.audit_logs (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  action       text not null,
  entity_type  text,
  entity_id    uuid,
  metadata     jsonb default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
alter table public.audit_logs enable row level security;

drop policy if exists "audit_own_all" on public.audit_logs;
create policy "audit_own_all" on public.audit_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists audit_logs_user_id_idx on public.audit_logs(user_id);

-- ============================================================================
-- 7. Trigger: on new auth.users → create profile + free-trial subscription
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (
    user_id, plan_name, status,
    current_period_start, current_period_end,
    shipments_quota, documents_quota,
    shipments_used, documents_used
  )
  values (
    new.id, 'free_trial', 'trialing',
    now(), now() + interval '7 days',
    3, 10,
    0, 0
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 8. updated_at triggers
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated      on public.profiles;
drop trigger if exists trg_companies_updated     on public.companies;
drop trigger if exists trg_subscriptions_updated on public.subscriptions;
drop trigger if exists trg_shipments_updated     on public.shipments;

create trigger trg_profiles_updated      before update on public.profiles      for each row execute function public.set_updated_at();
create trigger trg_companies_updated     before update on public.companies     for each row execute function public.set_updated_at();
create trigger trg_subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();
create trigger trg_shipments_updated     before update on public.shipments     for each row execute function public.set_updated_at();

-- ============================================================================
-- 9. Reload PostgREST schema cache so newly added columns are visible
--    to the REST API immediately (otherwise PGRST204 errors can occur).
-- ============================================================================
notify pgrst, 'reload schema';

-- ============================================================================
-- Done.
-- ============================================================================
