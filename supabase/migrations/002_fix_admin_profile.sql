-- Ejecutá esto una vez en SQL Editor (arregla el admin si se creó antes del trigger)
insert into public.profiles (id, email, role)
select id, email, 'admin'::public.app_role
from auth.users
where email = 'joacodimaro97@gmail.com'
on conflict (id) do update
set email = excluded.email,
    role = 'admin';
