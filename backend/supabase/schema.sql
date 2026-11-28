-- Tax Wrapper database. Run once in Supabase: SQL Editor > New query > paste > Run.
-- Safe to re-run: it uses "if not exists" and "create or replace".

-- 1. Profiles: one row per login (the login itself lives in Supabase Auth)
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  full_name  text not null default '',
  role       text not null default 'user' check (role in ('admin','user')),
  active     boolean not null default true,
  perms      jsonb not null default '{"tds":true,"inv":true,"cal":true,"tax":true}',
  created_at timestamptz not null default now()
);

-- Helper used by every security rule below
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and active);
$$;

-- 2. Saved invoices (each user sees only their own; admins see all)
create table if not exists public.invoices (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  invoice_no   text not null,
  invoice_date date,
  buyer_name   text not null default '',
  total        numeric(14,2) not null default 0,
  data         jsonb not null,            -- the full invoice exactly as the site builds it
  created_at   timestamptz not null default now()
);
create index if not exists invoices_owner_idx on public.invoices(owner, created_at desc);

-- 3. Saved parties (sellers, buyers, other)
create table if not exists public.masters (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category   text not null check (category in ('seller','buyer','other')),
  name       text not null,
  data       jsonb not null,              -- address, state, pincode, GST, bank details
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists masters_owner_idx on public.masters(owner, category);

-- 4. Site settings (for example whether login is required)
create table if not exists public.app_config (
  key   text primary key,
  value jsonb not null
);
insert into public.app_config(key, value) values ('requireLogin', 'true') on conflict do nothing;

-- 5. Row level security: nothing is readable unless a rule below allows it
alter table public.profiles   enable row level security;
alter table public.invoices   enable row level security;
alter table public.masters    enable row level security;
alter table public.app_config enable row level security;

drop policy if exists profiles_read   on public.profiles;
drop policy if exists profiles_admin  on public.profiles;
create policy profiles_read  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
-- Only admins change profiles from the browser. Users cannot raise their own role or permissions.
create policy profiles_admin on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists invoices_all on public.invoices;
create policy invoices_all on public.invoices for all to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());

drop policy if exists masters_all on public.masters;
create policy masters_all on public.masters for all to authenticated
  using (owner = auth.uid() or public.is_admin())
  with check (owner = auth.uid() or public.is_admin());

drop policy if exists config_read  on public.app_config;
drop policy if exists config_admin on public.app_config;
create policy config_read  on public.app_config for select to anon, authenticated using (true);
create policy config_admin on public.app_config for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 6. Keep masters.updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists masters_touch on public.masters;
create trigger masters_touch before update on public.masters
  for each row execute function public.touch_updated_at();

-- 7. FIRST ADMIN (run after you create the user in Authentication > Users, see SETUP.md)
-- insert into public.profiles(id, username, full_name, role)
-- select id, 'admin', 'Administrator', 'admin' from auth.users where email = 'admin@users.taxwrapper.in';
