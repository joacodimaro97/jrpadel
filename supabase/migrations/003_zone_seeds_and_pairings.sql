-- Numeración de equipos dentro de la zona + cruces configurables (3 o 4 parejas)

alter table public.zones
  add column if not exists slot_count int not null default 4
    check (slot_count in (3, 4));

alter table public.zones
  add column if not exists pairings jsonb not null default '[{"seed_a":1,"seed_b":4},{"seed_a":2,"seed_b":3}]'::jsonb;

alter table public.teams
  add column if not exists seed int;

-- Defaults de cruces
update public.zones
set slot_count = 4,
    pairings = '[{"seed_a":1,"seed_b":4},{"seed_a":2,"seed_b":3}]'::jsonb
where name in ('Zona A', 'Zona B');

-- Seeds Zona A
update public.teams set seed = 1 where name = 'FD team';
update public.teams set seed = 2 where name = 'JR padel';
update public.teams set seed = 3 where name = 'Bora Bora';
update public.teams set seed = 4 where name = 'Corona team';

-- Seeds Zona B
update public.teams set seed = 1 where name = 'Naranja mecanica';
update public.teams set seed = 2 where name = 'Devolvela';
update public.teams set seed = 3 where name = 'Comadreja''s team';
update public.teams set seed = 4 where name = 'AC padel';

-- Cualquier equipo sin seed: asignar el siguiente libre en su zona
with ranked as (
  select
    t.id,
    row_number() over (
      partition by t.zone_id
      order by t.seed nulls last, t.name
    ) as rn
  from public.teams t
)
update public.teams t
set seed = ranked.rn
from ranked
where t.id = ranked.id and t.seed is null;

alter table public.teams
  alter column seed set not null;

alter table public.teams
  drop constraint if exists teams_seed_positive;
alter table public.teams
  add constraint teams_seed_positive check (seed >= 1);

create unique index if not exists teams_zone_seed_uidx
  on public.teams (zone_id, seed);
