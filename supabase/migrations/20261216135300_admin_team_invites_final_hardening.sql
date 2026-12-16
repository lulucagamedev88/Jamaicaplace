-- Email invitations and final owner-only policies for administrative membership.

create table if not exists public.admin_team_invites (
  email text primary key,
  job_title text not null,
  permissions text[] not null default array['dashboard.view']::text[],
  status text not null default 'pending',
  created_by uuid not null references public.profiles(id) on delete restrict,
  accepted_user_id uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_team_invites_email_lower check (email = lower(btrim(email))),
  constraint admin_team_invites_job_title_check check (char_length(btrim(job_title)) between 2 and 120),
  constraint admin_team_invites_status_check check (status in ('pending','accepted','revoked')),
  constraint admin_team_invites_permissions_check
    check (
      permissions <@ array[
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
    )
);

create index if not exists admin_team_invites_created_by_idx
  on public.admin_team_invites(created_by);
create index if not exists admin_team_invites_accepted_user_id_idx
  on public.admin_team_invites(accepted_user_id);

alter table public.admin_team_invites enable row level security;
revoke all on public.admin_team_invites from anon;
grant select, insert, update on public.admin_team_invites to authenticated;

drop policy if exists admin_team_invites_owner_select on public.admin_team_invites;
create policy admin_team_invites_owner_select
on public.admin_team_invites for select to authenticated
using (private.is_platform_owner());

drop policy if exists admin_team_invites_owner_insert on public.admin_team_invites;
create policy admin_team_invites_owner_insert
on public.admin_team_invites for insert to authenticated
with check (
  private.is_platform_owner()
  and created_by = (select auth.uid())
  and status = 'pending'
);

drop policy if exists admin_team_invites_owner_update on public.admin_team_invites;
create policy admin_team_invites_owner_update
on public.admin_team_invites for update to authenticated
using (
  private.is_platform_owner()
  and status in ('pending','revoked')
)
with check (
  private.is_platform_owner()
  and status in ('pending','revoked')
  and created_by = (select auth.uid())
);

-- Accept an outstanding invite when a newly registered address is confirmed.
create or replace function private.accept_pending_admin_team_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_invite public.admin_team_invites%rowtype;
begin
  if new.email_confirmed_at is null or new.email is null then
    return new;
  end if;

  select *
    into v_invite
    from public.admin_team_invites i
   where i.email = lower(btrim(new.email))
     and i.status = 'pending'
   for update;

  if not found then
    return new;
  end if;

  if exists (
    select 1 from public.admin_team_members m
     where m.user_id = new.id and m.is_owner = true
  ) then
    update public.admin_team_invites
       set status = 'revoked', updated_at = now()
     where email = v_invite.email;
    return new;
  end if;

  insert into public.admin_team_members (
    user_id, email, job_title, permissions, status, is_owner,
    invited_by, accepted_at, created_at, updated_at
  )
  values (
    new.id, lower(btrim(new.email)), v_invite.job_title, v_invite.permissions,
    'active', false, v_invite.created_by, now(), now(), now()
  )
  on conflict (user_id) do update
    set email = excluded.email,
        job_title = excluded.job_title,
        permissions = excluded.permissions,
        status = 'active',
        is_owner = false,
        invited_by = excluded.invited_by,
        accepted_at = coalesce(public.admin_team_members.accepted_at, now()),
        updated_at = now()
  where not public.admin_team_members.is_owner;

  update public.admin_team_invites
     set status = 'accepted',
         accepted_user_id = new.id,
         accepted_at = now(),
         updated_at = now()
   where email = v_invite.email;

  return new;
end;
$function$;

revoke all on function private.accept_pending_admin_team_invite() from public, anon, authenticated;

drop trigger if exists on_auth_user_pending_admin_invite_created on auth.users;
create trigger on_auth_user_pending_admin_invite_created
after insert on auth.users
for each row
execute function private.accept_pending_admin_team_invite();

drop trigger if exists on_auth_user_pending_admin_invite_confirmed on auth.users;
create trigger on_auth_user_pending_admin_invite_confirmed
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.accept_pending_admin_team_invite();

-- If the invited email already belongs to a confirmed account, activate it now.
create or replace function private.activate_confirmed_admin_team_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user auth.users%rowtype;
begin
  if new.status <> 'pending' then
    return new;
  end if;

  select *
    into v_user
    from auth.users u
   where lower(u.email) = new.email
     and u.email_confirmed_at is not null
   limit 1;

  if not found then
    return new;
  end if;

  if exists (
    select 1 from public.admin_team_members m
     where m.user_id = v_user.id and m.is_owner = true
  ) then
    update public.admin_team_invites
       set status = 'revoked', updated_at = now()
     where email = new.email;
    return new;
  end if;

  insert into public.admin_team_members (
    user_id, email, job_title, permissions, status, is_owner,
    invited_by, accepted_at, created_at, updated_at
  )
  values (
    v_user.id, new.email, new.job_title, new.permissions, 'active',
    false, new.created_by, now(), now(), now()
  )
  on conflict (user_id) do update
    set email = excluded.email,
        job_title = excluded.job_title,
        permissions = excluded.permissions,
        status = 'active',
        is_owner = false,
        invited_by = excluded.invited_by,
        accepted_at = coalesce(public.admin_team_members.accepted_at, now()),
        updated_at = now()
  where not public.admin_team_members.is_owner;

  update public.admin_team_invites
     set status = 'accepted',
         accepted_user_id = v_user.id,
         accepted_at = now(),
         updated_at = now()
   where email = new.email;

  return new;
end;
$function$;

revoke all on function private.activate_confirmed_admin_team_invite() from public, anon, authenticated;

drop trigger if exists admin_team_invites_activate_existing_user on public.admin_team_invites;
create trigger admin_team_invites_activate_existing_user
after insert on public.admin_team_invites
for each row
execute function private.activate_confirmed_admin_team_invite();

drop trigger if exists admin_team_invites_activate_existing_user_reopened on public.admin_team_invites;
create trigger admin_team_invites_activate_existing_user_reopened
after update of status on public.admin_team_invites
for each row
when (old.status = 'revoked' and new.status = 'pending')
execute function private.activate_confirmed_admin_team_invite();

-- Synchronize the public profile role when a team member becomes active/suspended.
create or replace function private.sync_admin_team_member_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.is_owner then
    return new;
  end if;

  if new.status = 'active' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    update public.profiles
       set role = 'admin'::public.app_role, updated_at = now()
     where id = new.user_id;
  elsif new.status = 'suspended' and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    update public.profiles
       set role = 'customer'::public.app_role, updated_at = now()
     where id = new.user_id
       and role = 'admin'::public.app_role;
  end if;

  return new;
end;
$function$;

revoke all on function private.sync_admin_team_member_profile_role() from public, anon, authenticated;

drop trigger if exists admin_team_members_sync_profile_role on public.admin_team_members;
create trigger admin_team_members_sync_profile_role
after insert or update of status on public.admin_team_members
for each row
execute function private.sync_admin_team_member_profile_role();

