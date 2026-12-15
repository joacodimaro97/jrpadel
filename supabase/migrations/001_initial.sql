-- Torneo JR - esquema inicial
-- Ejecutar en el SQL Editor de Supabase o con supabase db push

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.category as enum ('8VA', '7MA', '6TA', '+10');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.branch as enum ('Damas', 'Caballeros');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.cross_rule as enum ('ganadores', 'perdedores');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.app_role as enum ('admin');
exception when duplicate_object then null;
end $$;

-- Zonas
create table if not exists public.zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- Equipos
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  zone_id uuid not null references public.zones (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists teams_zone_id_idx on public.teams (zone_id);

-- Reglas de puntuación (fila única, editable por admin)
create table if not exists public.scoring_config (
  id int primary key default 1 check (id = 1),
  points_win numeric(6, 2) not null default 2,
  points_loss numeric(6, 2) not null default 1,
  points_per_game numeric(6, 2) not null default 0.5,
  updated_at timestamptz not null default now()
);

insert into public.scoring_config (id, points_win, points_loss, points_per_game)
values (1, 2, 1, 0.5)
on conflict (id) do nothing;

-- Perfiles / roles (vinculado a auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  role public.app_role not null default 'admin',
  created_at timestamptz not null default now()
);

-- Partidos
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  match_date date not null,
  start_time time not null,
  duration_minutes int not null default 40 check (duration_minutes > 0),
  category public.category not null,
  branch public.branch not null,
  team1_id uuid references public.teams (id) on delete restrict,
  team2_id uuid references public.teams (id) on delete restrict,
  zone_id uuid references public.zones (id) on delete set null,
  label text,
  source_match_a_id uuid references public.matches (id) on delete set null,
  source_match_b_id uuid references public.matches (id) on delete set null,
  cross_rule public.cross_rule,
  games_team1 int check (games_team1 is null or games_team1 >= 0),
  games_team2 int check (games_team2 is null or games_team2 >= 0),
  winner_id uuid references public.teams (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_different_teams check (
    team1_id is null or team2_id is null or team1_id <> team2_id
  ),
  constraint matches_games_pair check (
    (games_team1 is null and games_team2 is null)
    or (games_team1 is not null and games_team2 is not null)
  ),
  constraint matches_no_draw check (
    games_team1 is null
    or games_team2 is null
    or games_team1 <> games_team2
  ),
  constraint matches_cross_complete check (
    (cross_rule is null and source_match_a_id is null and source_match_b_id is null)
    or (cross_rule is not null and source_match_a_id is not null and source_match_b_id is not null)
  )
);

create index if not exists matches_date_time_idx on public.matches (match_date, start_time);
create index if not exists matches_team1_idx on public.matches (team1_id);
create index if not exists matches_team2_idx on public.matches (team2_id);
create index if not exists matches_source_a_idx on public.matches (source_match_a_id);
create index if not exists matches_source_b_idx on public.matches (source_match_b_id);

-- updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists matches_set_updated_at on public.matches;
create trigger matches_set_updated_at
before update on public.matches
for each row execute function public.set_updated_at();

drop trigger if exists scoring_config_set_updated_at on public.scoring_config;
create trigger scoring_config_set_updated_at
before update on public.scoring_config
for each row execute function public.set_updated_at();

-- Al guardar resultado: calcular ganador (cruces se propagan en server actions)
create or replace function public.apply_match_result()
returns trigger
language plpgsql
as $$
begin
  if new.games_team1 is not null and new.games_team2 is not null then
    if new.team1_id is null or new.team2_id is null then
      raise exception 'No se puede cargar resultado sin ambos equipos';
    end if;
    if new.games_team1 = new.games_team2 then
      raise exception 'No se permiten empates';
    end if;
    if new.games_team1 > new.games_team2 then
      new.winner_id := new.team1_id;
    else
      new.winner_id := new.team2_id;
    end if;
  else
    new.winner_id := null;
    new.games_team1 := null;
    new.games_team2 := null;
  end if;
  return new;
end;
$$;

drop trigger if exists matches_apply_result on public.matches;
create trigger matches_apply_result
before insert or update of games_team1, games_team2, team1_id, team2_id
on public.matches
for each row execute function public.apply_match_result();
-- Vista de posiciones (fuente de verdad: partidos finalizados + scoring_config)
create or replace view public.standings as
with config as (
  select points_win, points_loss, points_per_game from public.scoring_config where id = 1
),
team_results as (
  select
    t.id as team_id,
    t.name as team_name,
    z.name as zone_name,
    m.category,
    case when m.winner_id = t.id then 1 else 0 end as won,
    case when m.winner_id is not null and m.winner_id <> t.id then 1 else 0 end as lost,
    case when m.team1_id = t.id then coalesce(m.games_team1, 0) else coalesce(m.games_team2, 0) end as games_won
  from public.teams t
  join public.zones z on z.id = t.zone_id
  left join public.matches m
    on (m.team1_id = t.id or m.team2_id = t.id)
   and m.games_team1 is not null
   and m.games_team2 is not null
),
agg as (
  select
    team_id,
    team_name,
    zone_name,
    coalesce(sum(won), 0)::int as matches_won,
    coalesce(sum(lost), 0)::int as matches_lost,
    coalesce(sum(games_won), 0)::int as games_won
  from team_results
  group by team_id, team_name, zone_name
)
select
  a.team_id,
  a.team_name,
  a.zone_name,
  a.matches_won,
  a.matches_lost,
  a.games_won,
  (a.matches_won * c.points_win + a.matches_lost * c.points_loss)::numeric as points_from_matches,
  (a.games_won * c.points_per_game)::numeric as points_from_games,
  (
    a.matches_won * c.points_win
    + a.matches_lost * c.points_loss
    + a.games_won * c.points_per_game
  )::numeric as total_points
from agg a
cross join config c
order by total_points desc, a.games_won desc, a.team_name asc;

-- Vista detalle por equipo y categoría
create or replace view public.standings_by_category as
with config as (
  select points_win, points_loss, points_per_game from public.scoring_config where id = 1
),
expanded as (
  select
    t.id as team_id,
    t.name as team_name,
    cat.category,
    coalesce(sum(case when m.winner_id = t.id then 1 else 0 end), 0)::int as matches_won,
    coalesce(sum(case when m.winner_id is not null and m.winner_id <> t.id then 1 else 0 end), 0)::int as matches_lost,
    coalesce(sum(case when m.team1_id = t.id then m.games_team1 else m.games_team2 end), 0)::int as games_won
  from public.teams t
  cross join (select unnest(enum_range(null::public.category)) as category) cat
  left join public.matches m
    on (m.team1_id = t.id or m.team2_id = t.id)
   and m.category = cat.category
   and m.games_team1 is not null
   and m.games_team2 is not null
  group by t.id, t.name, cat.category
)
select
  e.*,
  (e.matches_won * c.points_win + e.matches_lost * c.points_loss)::numeric as points_from_matches,
  (e.games_won * c.points_per_game)::numeric as points_from_games,
  (
    e.matches_won * c.points_win
    + e.matches_lost * c.points_loss
    + e.games_won * c.points_per_game
  )::numeric as total_points
from expanded e
cross join config c
order by e.team_name, e.category;

-- Auto-crear perfil admin al registrarse (opcional; el primer usuario debe crearse desde Auth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'admin')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS
alter table public.zones enable row level security;
alter table public.teams enable row level security;
alter table public.matches enable row level security;
alter table public.scoring_config enable row level security;
alter table public.profiles enable row level security;

-- Lectura pública
drop policy if exists "zones_select_public" on public.zones;
drop policy if exists "teams_select_public" on public.teams;
drop policy if exists "matches_select_public" on public.matches;
drop policy if exists "scoring_select_public" on public.scoring_config;
create policy "zones_select_public" on public.zones for select using (true);
create policy "teams_select_public" on public.teams for select using (true);
create policy "matches_select_public" on public.matches for select using (true);
create policy "scoring_select_public" on public.scoring_config for select using (true);

-- Escritura solo admin autenticado con perfil
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

drop policy if exists "zones_write_admin" on public.zones;
drop policy if exists "teams_write_admin" on public.teams;
drop policy if exists "matches_write_admin" on public.matches;
drop policy if exists "scoring_write_admin" on public.scoring_config;
drop policy if exists "profiles_select_own" on public.profiles;

create policy "zones_write_admin" on public.zones
  for all using (public.is_admin()) with check (public.is_admin());

create policy "teams_write_admin" on public.teams
  for all using (public.is_admin()) with check (public.is_admin());

create policy "matches_write_admin" on public.matches
  for all using (public.is_admin()) with check (public.is_admin());

create policy "scoring_write_admin" on public.scoring_config
  for update using (public.is_admin()) with check (public.is_admin());

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

-- Seed zonas y equipos del torneo
insert into public.zones (id, name) values
  ('11111111-1111-1111-1111-111111111111', 'Zona A'),
  ('22222222-2222-2222-2222-222222222222', 'Zona B')
on conflict (name) do nothing;

insert into public.teams (name, zone_id) values
  ('FD team', '11111111-1111-1111-1111-111111111111'),
  ('JR padel', '11111111-1111-1111-1111-111111111111'),
  ('Bora Bora', '11111111-1111-1111-1111-111111111111'),
  ('Corona team', '11111111-1111-1111-1111-111111111111'),
  ('Naranja mecanica', '22222222-2222-2222-2222-222222222222'),
  ('Devolvela', '22222222-2222-2222-2222-222222222222'),
  ('Comadreja''s team', '22222222-2222-2222-2222-222222222222'),
  ('AC padel', '22222222-2222-2222-2222-222222222222')
on conflict (name) do nothing;

grant usage on schema public to anon, authenticated;
grant select on public.zones, public.teams, public.matches, public.scoring_config to anon, authenticated;
grant select on public.standings, public.standings_by_category to anon, authenticated;
grant all on public.zones, public.teams, public.matches to authenticated;
grant update on public.scoring_config to authenticated;
grant select on public.profiles to authenticated;
