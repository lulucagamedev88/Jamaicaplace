-- Mirrors Supabase migration 20261216102357_enforce_admin_operator_not_customer.
-- Admin accounts are platform operators and may publish official listings,
-- but must never act as marketplace buyers or bidders.

drop policy if exists cart_items_owner_all on public.cart_items;
create policy cart_items_owner_all on public.cart_items
for all to authenticated
using (user_id = (select auth.uid()) and not (select private.is_admin()))
with check (user_id = (select auth.uid()) and not (select private.is_admin()));

drop policy if exists favorites_owner_all on public.favorites;
create policy favorites_owner_all on public.favorites
for all to authenticated
using (user_id = (select auth.uid()) and not (select private.is_admin()))
with check (user_id = (select auth.uid()) and not (select private.is_admin()));

drop policy if exists auction_favorites_owner_all on public.auction_favorites;
create policy auction_favorites_owner_all on public.auction_favorites
for all to authenticated
using (user_id = (select auth.uid()) and not (select private.is_admin()))
with check (user_id = (select auth.uid()) and not (select private.is_admin()));

drop policy if exists product_reviews_owner_insert on public.product_reviews;
create policy product_reviews_owner_insert on public.product_reviews
for insert to authenticated
with check (user_id = (select auth.uid()) and not (select private.is_admin()));

drop policy if exists product_reviews_owner_update on public.product_reviews;
create policy product_reviews_owner_update on public.product_reviews
for update to authenticated
using (user_id = (select auth.uid()) and not (select private.is_admin()))
with check (user_id = (select auth.uid()) and not (select private.is_admin()));

drop policy if exists product_reviews_owner_delete on public.product_reviews;
create policy product_reviews_owner_delete on public.product_reviews
for delete to authenticated
using (user_id = (select auth.uid()) and not (select private.is_admin()));

create or replace function private.create_demo_order(p_delivery_location text, p_buyer_note text default '')
returns public.orders language plpgsql security definer set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_total numeric(14,2);
  v_order public.orders%rowtype;
begin
  if v_user_id is null then
    raise exception 'É necessário iniciar sessão.' using errcode='28000';
  end if;
  if private.is_admin() then
    raise exception 'Contas administrativas não podem efetuar compras.' using errcode='42501';
  end if;
  if p_delivery_location is null or char_length(trim(p_delivery_location)) < 3 or char_length(p_delivery_location) > 240 then
    raise exception 'Indica uma localização de entrega válida.';
  end if;
  if coalesce(char_length(p_buyer_note),0) > 1000 then
    raise exception 'A observação excede o limite permitido.';
  end if;
  perform 1 from public.cart_items c where c.user_id=v_user_id order by c.product_id for update;
  if not exists(select 1 from public.cart_items c where c.user_id=v_user_id) then
    raise exception 'O carrinho está vazio.';
  end if;
  perform p.id from public.products p join public.cart_items c on c.product_id=p.id
    where c.user_id=v_user_id order by p.id for update of p;
  if exists (
    select 1 from public.cart_items c join public.products p on p.id=c.product_id
    where c.user_id=v_user_id and (p.status <> 'active' or p.stock < c.quantity or p.seller_id=v_user_id)
  ) then
    raise exception 'Um produto está indisponível, sem stock suficiente ou pertence à tua própria loja.';
  end if;
  select coalesce(sum(p.price_aoa*c.quantity),0)+(count(distinct p.seller_id)*2500)
    into v_total from public.cart_items c join public.products p on p.id=c.product_id
    where c.user_id=v_user_id and p.status='active';
  if v_total <= 0 then raise exception 'Não foi possível calcular o total da encomenda.'; end if;
  insert into public.orders(buyer_id,status,total_aoa,delivery_location,buyer_note)
    values(v_user_id,'pending_confirmation',v_total,trim(p_delivery_location),coalesce(p_buyer_note,''))
    returning * into v_order;
  insert into public.order_items(order_id,product_id,seller_id,product_title,unit_price_aoa,quantity,line_total_aoa)
    select v_order.id,p.id,p.seller_id,p.title,p.price_aoa,c.quantity,p.price_aoa*c.quantity
    from public.cart_items c join public.products p on p.id=c.product_id where c.user_id=v_user_id;
  update public.products p set stock=p.stock-c.quantity,
    status=case when p.stock-c.quantity=0 then 'sold'::public.product_status else p.status end,
    updated_at=now()
    from public.cart_items c where c.user_id=v_user_id and c.product_id=p.id;
  delete from public.cart_items where user_id=v_user_id;
  return v_order;
end;
$function$;

create or replace function private.place_bid(p_auction_id uuid, p_amount_aoa numeric)
returns public.bids language plpgsql security definer set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_auction public.auctions%rowtype;
  v_bid public.bids%rowtype;
  v_min numeric(14,2);
  v_display_name text;
begin
  if v_user_id is null then
    raise exception 'É necessário iniciar sessão.' using errcode='28000';
  end if;
  if private.is_admin() then
    raise exception 'Contas administrativas não podem participar em licitações.' using errcode='42501';
  end if;
  select * into v_auction from public.auctions where id=p_auction_id for update;
  if not found then raise exception 'Leilão não encontrado.'; end if;
  if v_auction.status <> 'active' or now() < v_auction.start_time or now() >= v_auction.end_time then
    raise exception 'Este leilão não está ativo.';
  end if;
  if v_auction.created_by=v_user_id then raise exception 'Não podes licitar numa licitação criada por ti.'; end if;
  v_min := case when not exists(select 1 from public.bids b where b.auction_id=p_auction_id)
    then v_auction.starting_price_aoa else v_auction.current_bid_aoa+v_auction.min_increment_aoa end;
  if p_amount_aoa is null or p_amount_aoa < v_min then raise exception 'A oferta mínima é % Kz.',v_min; end if;
  select coalesce(p.display_name,'Utilizador') into v_display_name from public.profiles p where p.id=v_user_id;
  insert into public.bids(auction_id,bidder_id,amount_aoa,bidder_display_name)
    values(p_auction_id,v_user_id,p_amount_aoa,coalesce(v_display_name,'Utilizador')) returning * into v_bid;
  update public.auctions set current_bid_aoa=p_amount_aoa,winner_id=v_user_id,updated_at=now() where id=p_auction_id;
  return v_bid;
end;
$function$;
