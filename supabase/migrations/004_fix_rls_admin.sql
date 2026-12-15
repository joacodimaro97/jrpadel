-- 1) Asegurar perfil admin para todos los usuarios Auth existentes
insert into public.profiles (id, email, role)
select id, email, 'admin'::public.app_role
from auth.users
on conflict (id) do update
set email = excluded.email,
    role = 'admin';

-- 2) is_admin: cualquier usuario autenticado (solo hay altas manuales en Auth)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null;
$$;
