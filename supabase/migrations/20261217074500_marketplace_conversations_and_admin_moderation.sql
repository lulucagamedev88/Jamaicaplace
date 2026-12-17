-- Persistent buyer/seller conversations with owner/admin moderation.
-- Admin can monitor and remove conversations; buyers and sellers only see their own threads.

alter table public.admin_team_members
  drop constraint if exists admin_team_members_permissions_check;

alter table public.admin_team_members
  add constraint admin_team_members_permissions_check
  check (
    is_owner or permissions <@ array[
      'dashboard.view',
      'products.view','products.manage',
      'places.view','places.manage',
      'auctions.view','auctions.manage',
      'orders.view','orders.manage',
      'sellers.view','sellers.manage',
      'users.view',
      'marketing.manage',
      'marketplace.view','marketplace.manage'
    ]::text[]
  );

alter table public.admin_team_invites
  drop constraint if exists admin_team_invites_permissions_check;

alter table public.admin_team_invites
  add constraint admin_team_invites_permissions_check
  check (
    permissions <@ array[
      'dashboard.view',
      'products.view','products.manage',
      'places.view','places.manage',
      'auctions.view','auctions.manage',
      'orders.view','orders.manage',
      'sellers.view','sellers.manage',
      'users.view',
      'marketing.manage',
      'marketplace.view','marketplace.manage'
    ]::text[]
    and 'dashboard.view' = any(permissions)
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
    'marketing.manage',
    'marketplace.view','marketplace.manage'
  ]::text[]
  and 'dashboard.view' = any(permissions)
);

create table if not exists public.marketplace_conversations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  product_title text not null,
  product_price_aoa numeric(14,2) not null default 0,
  product_image text not null default '',
  buyer_name text not null,
  seller_name text not null,
  last_message_text text not null default '',
  last_message_at timestamptz not null default now(),
  unread_for_buyer integer not null default 0 check (unread_for_buyer >= 0),
  unread_for_seller integer not null default 0 check (unread_for_seller >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketplace_conversations_distinct_participants check (buyer_id <> seller_id),
  constraint marketplace_conversations_product_buyer_unique unique (product_id, buyer_id)
);

create index if not exists marketplace_conversations_buyer_last_message_idx
  on public.marketplace_conversations(buyer_id, last_message_at desc);
create index if not exists marketplace_conversations_seller_last_message_idx
  on public.marketplace_conversations(seller_id, last_message_at desc);
create index if not exists marketplace_conversations_product_idx
  on public.marketplace_conversations(product_id);

create table if not exists public.marketplace_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.marketplace_conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  body text not null check (char_length(btrim(body)) between 1 and 600),
  created_at timestamptz not null default now()
);

create index if not exists marketplace_messages_conversation_created_idx
  on public.marketplace_messages(conversation_id, created_at asc);
create index if not exists marketplace_messages_sender_created_idx
  on public.marketplace_messages(sender_id, created_at desc);

alter table public.marketplace_conversations enable row level security;
alter table public.marketplace_messages enable row level security;

revoke all on public.marketplace_conversations from anon;
revoke all on public.marketplace_messages from anon;
grant select, insert, delete on public.marketplace_conversations to authenticated;
grant select, insert, delete on public.marketplace_messages to authenticated;
grant update(unread_for_buyer, unread_for_seller) on public.marketplace_conversations to authenticated;

drop policy if exists marketplace_conversations_participant_or_admin_select on public.marketplace_conversations;
create policy marketplace_conversations_participant_or_admin_select
on public.marketplace_conversations
for select to authenticated
using (
  buyer_id = (select auth.uid())
  or seller_id = (select auth.uid())
  or private.has_admin_permission('marketplace.view')
  or private.has_admin_permission('marketplace.manage')
);

drop policy if exists marketplace_conversations_buyer_insert on public.marketplace_conversations;
create policy marketplace_conversations_buyer_insert
on public.marketplace_conversations
for insert to authenticated
with check (
  buyer_id = (select auth.uid())
  and buyer_id <> seller_id
  and not private.is_admin()
  and exists (
    select 1
      from public.products p
     where p.id = product_id
       and p.seller_id = seller_id
       and p.status = 'active'::public.product_status
  )
);

drop policy if exists marketplace_conversations_participant_read_update on public.marketplace_conversations;
create policy marketplace_conversations_participant_read_update
on public.marketplace_conversations
for update to authenticated
using (
  buyer_id = (select auth.uid())
  or seller_id = (select auth.uid())
)
with check (
  buyer_id = (select auth.uid())
  or seller_id = (select auth.uid())
);

drop policy if exists marketplace_conversations_admin_delete on public.marketplace_conversations;
create policy marketplace_conversations_admin_delete
on public.marketplace_conversations
for delete to authenticated
using (private.has_admin_permission('marketplace.manage'));

drop policy if exists marketplace_messages_participant_or_admin_select on public.marketplace_messages;
create policy marketplace_messages_participant_or_admin_select
on public.marketplace_messages
for select to authenticated
using (
  exists (
    select 1
      from public.marketplace_conversations c
     where c.id = conversation_id
       and (
         c.buyer_id = (select auth.uid())
         or c.seller_id = (select auth.uid())
       )
  )
  or private.has_admin_permission('marketplace.view')
  or private.has_admin_permission('marketplace.manage')
);

drop policy if exists marketplace_messages_participant_insert on public.marketplace_messages;
create policy marketplace_messages_participant_insert
on public.marketplace_messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
      from public.marketplace_conversations c
     where c.id = conversation_id
       and (
         c.buyer_id = (select auth.uid())
         or c.seller_id = (select auth.uid())
       )
  )
  and not private.is_admin()
);

drop policy if exists marketplace_messages_admin_delete on public.marketplace_messages;
create policy marketplace_messages_admin_delete
on public.marketplace_messages
for delete to authenticated
using (private.has_admin_permission('marketplace.manage'));

create or replace function private.sync_marketplace_conversation_after_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.marketplace_conversations c
     set last_message_text = new.body,
         last_message_at = new.created_at,
         unread_for_buyer = case
           when new.sender_id = c.buyer_id then 0
           else c.unread_for_buyer + 1
         end,
         unread_for_seller = case
           when new.sender_id = c.seller_id then 0
           else c.unread_for_seller + 1
         end,
         updated_at = now()
   where c.id = new.conversation_id;

  return new;
end;
$function$;

revoke all on function private.sync_marketplace_conversation_after_message() from public, anon, authenticated;

drop trigger if exists marketplace_messages_sync_conversation on public.marketplace_messages;
create trigger marketplace_messages_sync_conversation
after insert on public.marketplace_messages
for each row
execute function private.sync_marketplace_conversation_after_message();

alter table public.marketplace_conversations replica identity full;
alter table public.marketplace_messages replica identity full;

do $publication$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'marketplace_conversations'
    ) then
      alter publication supabase_realtime add table public.marketplace_conversations;
    end if;
    if not exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'marketplace_messages'
    ) then
      alter publication supabase_realtime add table public.marketplace_messages;
    end if;
  end if;
end;
$publication$;
