-- JamaicaPlace administrative team and scoped role permissions.
-- The first confirmed administrator becomes the immutable platform owner.

create schema if not exists private;
grant usage on schema private to authenticated;

create table if not exists public.admin_team_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  job_title text not null,
  permissions text[] not null default array['dashboard.view']::text[],
  status text not null default 'invited',
  is_owner boolean not null default false,
  invited_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_team_members_job_title_check
    check (char_length(btrim(job_title)) between 2 and 120),
  constraint admin_team_members_status_check
    check (status in ('invited','active','suspended')),
  constraint admin_team_members_permissions_check
    check (
      is_owner or permissions <@ array[
        'dashboard.view',
        'products.view','products.manage',
        'places.view','places.manage',
        'auctions.view','auctions.manage',
        'orders.view','orders.manage',
        'sellers.view','sellers.manage',
        'users.view',
        'marketing.manage'
      ]::text[]
    )
);

create unique index if not exists admin_team_members_email_lower_uidx
  on public.admin_team_members(lower(email));
create index if not exists admin_team_members_status_idx
  on public.admin_team_members(status);
create index if not exists admin_team_members_invited_by_idx
  on public.admin_team_members(invited_by);

alter table public.admin_team_members enable row level security;
revoke all on public.admin_team_members from anon;
grant select, update on public.admin_team_members to authenticated;

create or replace function private.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
      from public.admin_team_members m
     where m.user_id = (select auth.uid())
       and m.is_owner = true
       and m.status = 'active'
  );
$function$;

create or replace function private.has_admin_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.is_platform_owner()
    or exists (
      select 1
        from public.admin_team_members m
       where m.user_id = (select auth.uid())
         and m.status = 'active'
         and not m.is_owner
         and p_permission = any(m.permissions)
    );
$function$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.is_platform_owner()
    or exists (
      select 1
        from public.admin_team_members m
       where m.user_id = (select auth.uid())
         and m.status = 'active'
    );
$function$;

revoke all on function private.is_platform_owner() from public, anon;
revoke all on function private.has_admin_permission(text) from public, anon;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_platform_owner() to authenticated;
grant execute on function private.has_admin_permission(text) to authenticated;
grant execute on function private.is_admin() to authenticated;

drop policy if exists admin_team_members_select on public.admin_team_members;
create policy admin_team_members_select
on public.admin_team_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or private.has_admin_permission('team.manage')
);

drop policy if exists admin_team_members_owner_update on public.admin_team_members;
create policy admin_team_members_owner_update
on public.admin_team_members
for update to authenticated
using (
  private.is_platform_owner()
  and not is_owner
  and status in ('active','suspended')
)
with check (
  private.is_platform_owner()
  and not is_owner
  and status in ('active','suspended')
  and permissions <@ array[
    'dashboard.view',
    'products.view','products.manage',
    'places.view','places.manage',
    'auctions.view','auctions.manage',
    'orders.view','orders.manage',
    'sellers.view','sellers.manage',
    'users.view',
    'marketing.manage'
  ]::text[]
  and 'dashboard.view' = any(permissions)
);

-- Promote the earliest administrator already present in the application.
insert into public.admin_team_members (
  user_id, email, job_title, permissions, status, is_owner,
  invited_by, accepted_at, created_at, updated_at
)
select
  p.id,
  lower(u.email),
  'Fundador e Administrador Principal',
  array[
    'dashboard.view',
    'products.view','products.manage',
    'places.view','places.manage',
    'auctions.view','auctions.manage',
    'orders.view','orders.manage',
    'sellers.view','sellers.manage',
    'users.view','marketing.manage','team.manage','settings.manage'
  ]::text[],
  'active',
  true,
  p.id,
  now(),
  now(),
  now()
from public.profiles p
join auth.users u on u.id = p.id
where p.role = 'admin'::public.app_role
order by p.created_at asc
limit 1
on conflict (user_id) do update
set email = excluded.email,
    job_title = 'Fundador e Administrador Principal',
    status = 'active',
    is_owner = true,
    updated_at = now();

