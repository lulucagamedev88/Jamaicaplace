-- Admin team, scoped permissions, and immutable platform owner.
-- The owner account is the already-verified first administrator.

create table if not exists public.admin_team_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  email text not null,
  job_title text not null check (char_length(trim(job_title)) between 2 and 120),
  permissions text[] not null default array['dashboard.view']::text[],
  status text not null default 'invited' check (status in ('invited','active','suspended')),
  is_owner boolean not null default false,
  invited_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_team_members_permissions_check check (
    permissions <@ array[
      'dashboard.view','products.view','products.manage',
      'places.view','places.manage','auctions.view','auctions.manage',
      'orders.view','orders.manage','sellers.view','sellers.manage',
      'users.view','marketing.manage','team.manage','settings.manage'
    ]::text[]
  )
);
create unique index if not exists admin_team_members_email_lower_uidx on public.admin_team_members (lower(email));
create index if not exists admin_team_members_status_idx on public.admin_team_members (status);
alter table public.admin_team_members enable row level security;
revoke all on public.admin_team_members from anon, authenticated;
grant select on public.admin_team_members to authenticated;

create or replace function private.is_platform_owner()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_team_members m
    where m.user_id = (select auth.uid()) and m.is_owner = true and m.status = 'active'
  );
$function$;

create or replace function private.has_admin_permission(p_permission text)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select private.is_platform_owner()
    or exists (
      select 1 from public.admin_team_members m
      where m.user_id = (select auth.uid())
        and m.status = 'active' and not m.is_owner
        and p_permission = any(m.permissions)
    );
$function$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $function$
  select private.is_platform_owner()
    or exists (
      select 1 from public.admin_team_members m
      where m.user_id = (select auth.uid()) and m.status = 'active'
    );
$function$;

grant usage on schema private to authenticated;
revoke execute on function private.is_platform_owner() from public, anon;
revoke execute on function private.has_admin_permission(text) from public, anon;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_platform_owner() to authenticated;
grant execute on function private.has_admin_permission(text) to authenticated;
grant execute on function private.is_admin() to authenticated;

insert into public.admin_team_members (
  user_id,email,job_title,permissions,status,is_owner,invited_by,accepted_at
)
values (
  '03bb167a-062c-4ca8-9c33-78a93b654422',
  'vandoluluca9@gmail.com',
  'Fundador e Administrador Principal',
  array[
    'dashboard.view','products.view','products.manage',
    'places.view','places.manage','auctions.view','auctions.manage',
    'orders.view','orders.manage','sellers.view','sellers.manage',
    'users.view','marketing.manage','team.manage','settings.manage'
  ]::text[],
  'active',true,'03bb167a-062c-4ca8-9c33-78a93b654422',now()
)
on conflict (user_id) do update set
  email=excluded.email,job_title=excluded.job_title,permissions=excluded.permissions,
  status='active',is_owner=true,updated_at=now();

drop policy if exists admin_team_members_select on public.admin_team_members;
create policy admin_team_members_select on public.admin_team_members
for select to authenticated
using (user_id=(select auth.uid()) or private.has_admin_permission('team.manage'));

create or replace function public.prevent_profile_role_escalation()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if old.role='customer'::public.app_role and new.role='seller'::public.app_role
       and exists(select 1 from public.seller_profiles s where s.user_id=new.id and s.is_active=true) then
      return new;
    end if;
    if new.role='admin'::public.app_role
       and exists(select 1 from public.admin_team_members m where m.user_id=new.id and m.status='active') then
      return new;
    end if;
    if old.role='admin'::public.app_role and new.role='customer'::public.app_role
       and exists(select 1 from public.admin_team_members m where m.user_id=new.id and m.status='suspended' and m.is_owner=false) then
      return new;
    end if;
    raise exception 'A alteração de permissões requer uma ativação válida de vendedor ou autorização administrativa.';
  end if;
  return new;
end;
$function$;

create or replace function private.activate_invited_admin_member()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.admin_team_members
       set status='active',accepted_at=coalesce(accepted_at,now()),updated_at=now()
     where user_id=new.id and status='invited' and is_owner=false;
    if found then
      update public.profiles set role='admin'::public.app_role,updated_at=now() where id=new.id;
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists on_auth_user_admin_invite_accepted on auth.users;
create trigger on_auth_user_admin_invite_accepted
after update of email_confirmed_at on auth.users
for each row
when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function private.activate_invited_admin_member();

drop policy if exists auctions_admin_delete on public.auctions;
create policy auctions_admin_delete on public.auctions for delete to authenticated
using (private.has_admin_permission('auctions.manage'));
drop policy if exists auctions_admin_insert on public.auctions;
create policy auctions_admin_insert on public.auctions for insert to authenticated
with check (private.has_admin_permission('auctions.manage'));
drop policy if exists auctions_admin_update on public.auctions;
create policy auctions_admin_update on public.auctions for update to authenticated
using (private.has_admin_permission('auctions.manage'))
with check (private.has_admin_permission('auctions.manage'));
drop policy if exists auctions_read_public on public.auctions;
create policy auctions_read_public on public.auctions for select to anon,authenticated
using (status <> 'draft' or private.has_admin_permission('auctions.view') or private.has_admin_permission('auctions.manage'));

drop policy if exists places_admin_delete on public.places;
create policy places_admin_delete on public.places for delete to authenticated
using (private.has_admin_permission('places.manage'));
drop policy if exists places_admin_insert on public.places;
create policy places_admin_insert on public.places for insert to authenticated
with check (private.has_admin_permission('places.manage'));
drop policy if exists places_admin_update on public.places;
create policy places_admin_update on public.places for update to authenticated
using (private.has_admin_permission('places.manage'))
with check (private.has_admin_permission('places.manage'));
drop policy if exists places_read_active on public.places;
create policy places_read_active on public.places for select to anon,authenticated
using (active or private.has_admin_permission('places.view') or private.has_admin_permission('places.manage'));

drop policy if exists products_read_active_or_owner on public.products;
create policy products_read_active_or_owner on public.products for select to anon,authenticated
using (status='active' or seller_id=(select auth.uid())
  or private.has_admin_permission('products.view') or private.has_admin_permission('products.manage'));

drop policy if exists products_insert_as_seller on public.products;
create policy products_insert_as_seller on public.products for insert to authenticated
with check (
  (seller_id=(select auth.uid()) and exists(
    select 1 from public.seller_profiles s where s.user_id=(select auth.uid()) and s.is_active
  ))
  or (private.has_admin_permission('products.manage') and exists(
    select 1 from public.seller_profiles s where s.user_id=seller_id and s.store_name='JamaicaPlace Oficial' and s.is_active
  ))
);

drop policy if exists products_update_owner on public.products;
create policy products_update_owner on public.products for update to authenticated
using (seller_id=(select auth.uid()) or private.has_admin_permission('products.manage'))
with check (
  seller_id=(select auth.uid())
  or (private.has_admin_permission('products.manage') and exists(
    select 1 from public.seller_profiles s where s.user_id=seller_id and s.store_name='JamaicaPlace Oficial' and s.is_active
  ))
);

drop policy if exists products_delete_owner on public.products;
create policy products_delete_owner on public.products for delete to authenticated
using (seller_id=(select auth.uid()) or private.has_admin_permission('products.manage'));

drop policy if exists product_images_read on public.product_images;
create policy product_images_read on public.product_images for select to anon,authenticated
using (
  exists(select 1 from public.products p where p.id=product_images.product_id and p.status='active')
  or seller_id=(select auth.uid())
  or private.has_admin_permission('products.view')
  or private.has_admin_permission('products.manage')
);

drop policy if exists product_images_insert_owner on public.product_images;
create policy product_images_insert_owner on public.product_images for insert to authenticated
with check (
  (seller_id=(select auth.uid()) and split_part(storage_path,'/',1)=(select auth.uid())::text
   and exists(select 1 from public.products p where p.id=product_id and p.seller_id=(select auth.uid())))
  or (private.has_admin_permission('products.manage') and exists(
    select 1 from public.products p join public.seller_profiles s on s.user_id=p.seller_id
    where p.id=product_images.product_id and p.seller_id=product_images.seller_id
      and s.store_name='JamaicaPlace Oficial' and s.is_active
      and split_part(product_images.storage_path,'/',1)=p.seller_id::text
  ))
);

drop policy if exists product_images_delete_owner on public.product_images;
create policy product_images_delete_owner on public.product_images for delete to authenticated
using (seller_id=(select auth.uid()) or private.has_admin_permission('products.manage'));

drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles for select to authenticated
using (id=(select auth.uid()) or private.has_admin_permission('users.view') or private.has_admin_permission('team.manage'));

drop policy if exists seller_profiles_read on public.seller_profiles;
create policy seller_profiles_read on public.seller_profiles for select to anon,authenticated
using (is_active or user_id=(select auth.uid()) or private.has_admin_permission('sellers.view') or private.has_admin_permission('sellers.manage'));

drop policy if exists seller_profiles_update_self on public.seller_profiles;
create policy seller_profiles_update_self on public.seller_profiles for update to authenticated
using (user_id=(select auth.uid()) or private.has_admin_permission('sellers.manage'))
with check (user_id=(select auth.uid()) or private.has_admin_permission('sellers.manage'));

drop policy if exists orders_read_buyer_seller_admin on public.orders;
create policy orders_read_buyer_seller_admin on public.orders for select to authenticated
using (
  buyer_id=(select auth.uid()) or private.has_admin_permission('orders.view') or private.has_admin_permission('orders.manage')
  or exists(select 1 from public.order_items oi where oi.order_id=orders.id and oi.seller_id=(select auth.uid()))
);

drop policy if exists order_items_read_buyer_seller_admin on public.order_items;
create policy order_items_read_buyer_seller_admin on public.order_items for select to authenticated
using (
  exists(select 1 from public.orders o where o.id=order_items.order_id and o.buyer_id=(select auth.uid()))
  or seller_id=(select auth.uid()) or private.has_admin_permission('orders.view') or private.has_admin_permission('orders.manage')
);

create or replace function private.prevent_product_seller_reassignment()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  if new.seller_id is distinct from old.seller_id
     and auth.uid() is not null and not private.is_platform_owner() then
    raise exception 'Apenas o administrador principal pode transferir a propriedade de um produto.';
  end if;
  return new;
end;
$function$;
drop trigger if exists products_prevent_seller_reassignment on public.products;
create trigger products_prevent_seller_reassignment before update of seller_id on public.products
for each row execute function private.prevent_product_seller_reassignment();

drop policy if exists product_images_upload_own_folder on storage.objects;
create policy product_images_upload_own_folder on storage.objects for insert to authenticated
with check (
  bucket_id='product-images'
  and storage.extension(name)=any(array['jpg','jpeg','png','webp']::text[])
  and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or (private.has_admin_permission('products.manage') and exists(
      select 1 from public.products p join public.seller_profiles s on s.user_id=p.seller_id
      where p.id::text=(storage.foldername(name))[2] and p.seller_id::text=(storage.foldername(name))[1]
        and s.store_name='JamaicaPlace Oficial' and s.is_active
    ))
  )
);

drop policy if exists product_images_update_own_folder on storage.objects;
create policy product_images_update_own_folder on storage.objects for update to authenticated
using (
  bucket_id='product-images' and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or (private.has_admin_permission('products.manage') and exists(
      select 1 from public.products p join public.seller_profiles s on s.user_id=p.seller_id
      where p.id::text=(storage.foldername(name))[2] and p.seller_id::text=(storage.foldername(name))[1]
        and s.store_name='JamaicaPlace Oficial' and s.is_active
    ))
  )
)
with check (
  bucket_id='product-images' and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or (private.has_admin_permission('products.manage') and exists(
      select 1 from public.products p join public.seller_profiles s on s.user_id=p.seller_id
      where p.id::text=(storage.foldername(name))[2] and p.seller_id::text=(storage.foldername(name))[1]
        and s.store_name='JamaicaPlace Oficial' and s.is_active
    ))
  )
);

drop policy if exists product_images_delete_own_folder on storage.objects;
create policy product_images_delete_own_folder on storage.objects for delete to authenticated
using (
  bucket_id='product-images' and (
    (storage.foldername(name))[1]=(select auth.uid())::text
    or (private.has_admin_permission('products.manage') and exists(
      select 1 from public.products p join public.seller_profiles s on s.user_id=p.seller_id
      where p.id::text=(storage.foldername(name))[2] and p.seller_id::text=(storage.foldername(name))[1]
        and s.store_name='JamaicaPlace Oficial' and s.is_active
    ))
  )
);

create or replace function private.update_seller_order_status(p_order_id uuid,p_seller_id uuid,p_status public.order_status)
returns integer language plpgsql security definer set search_path = ''
as $function$
declare v_user_id uuid := auth.uid(); v_count integer;
begin
  if v_user_id is null then raise exception 'É necessário iniciar sessão.' using errcode='28000'; end if;
  if p_status='pending_confirmation' then raise exception 'Estado de encomenda inválido para atualização.'; end if;
  if v_user_id<>p_seller_id and not private.has_admin_permission('orders.manage') then
    raise exception 'Só o vendedor responsável ou um administrador com permissão de encomendas pode atualizar este envio.' using errcode='42501';
  end if;
  if not exists(select 1 from public.order_items oi where oi.order_id=p_order_id and oi.seller_id=p_seller_id) then
    raise exception 'Não existe uma encomenda deste vendedor com esse identificador.';
  end if;
  update public.order_items set seller_status=p_status where order_id=p_order_id and seller_id=p_seller_id;
  get diagnostics v_count=row_count;
  return v_count;
end;
$function$;
