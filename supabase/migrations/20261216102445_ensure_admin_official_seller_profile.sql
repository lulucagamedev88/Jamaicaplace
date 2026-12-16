-- Mirrors Supabase migration 20261216102445_ensure_admin_official_seller_profile.
-- Admins can publish platform-owned products without acquiring a customer role.
insert into public.seller_profiles (user_id, store_name, location, description, is_active)
select p.id, 'JamaicaPlace Oficial', 'Luanda',
       'Perfil interno de vendas da plataforma; não representa uma conta de cliente.', true
from public.profiles p
where p.role = 'admin'
on conflict (user_id) do update
set store_name = excluded.store_name,
    location = excluded.location,
    description = excluded.description,
    is_active = true,
    updated_at = now();
