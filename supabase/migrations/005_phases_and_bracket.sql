-- Fase de partido (zona vs llave) + config de llave del torneo

alter table public.matches
  add column if not exists phase text not null default 'zona';

alter table public.matches
  drop constraint if exists matches_phase_check;
alter table public.matches
  add constraint matches_phase_check check (phase in ('zona', 'llave'));

alter table public.matches
  add column if not exists bracket_stage text;

alter table public.matches
  drop constraint if exists matches_bracket_stage_check;
alter table public.matches
  add constraint matches_bracket_stage_check
  check (
    bracket_stage is null
    or bracket_stage in ('octavos', 'cuartos', 'semifinal', 'final')
  );

alter table public.matches
  add column if not exists is_bye boolean not null default false;

-- Config del torneo (fila única)
create table if not exists public.tournament_config (
  id int primary key default 1 check (id = 1),
  name text not null default 'Torneo JR',
  bracket_start text not null default 'cuartos'
    check (bracket_start in ('octavos', 'cuartos', 'semifinal', 'final')),
  updated_at timestamptz not null default now()
);

insert into public.tournament_config (id, name, bracket_start)
values (1, 'Torneo JR', 'cuartos')
on conflict (id) do nothing;

alter table public.tournament_config enable row level security;

drop policy if exists "tournament_select_public" on public.tournament_config;
drop policy if exists "tournament_write_admin" on public.tournament_config;

create policy "tournament_select_public" on public.tournament_config
  for select using (true);

create policy "tournament_write_admin" on public.tournament_config
  for update using (public.is_admin()) with check (public.is_admin());

grant select on public.tournament_config to anon, authenticated;
grant update on public.tournament_config to authenticated;

-- Defaults de cruces zona 3: todos contra todos
update public.zones
set pairings = '[{"seed_a":1,"seed_b":2},{"seed_a":2,"seed_b":3},{"seed_a":1,"seed_b":3}]'::jsonb
where slot_count = 3;

-- Zona 4: primera ronda 1vs4 y 2vs3 (gan vs gan / perd vs perd se arman como cruces de zona)
update public.zones
set pairings = '[{"seed_a":1,"seed_b":4},{"seed_a":2,"seed_b":3}]'::jsonb
where slot_count = 4;

-- BYE: un solo equipo avanza sin jugar
create or replace function public.apply_match_result()
returns trigger
language plpgsql
as $$
begin
  if coalesce(new.is_bye, false) then
    if new.team1_id is not null and new.team2_id is null then
      new.winner_id := new.team1_id;
    elsif new.team2_id is not null and new.team1_id is null then
      new.winner_id := new.team2_id;
    elsif new.team1_id is not null then
      new.winner_id := new.team1_id;
    else
      new.winner_id := null;
    end if;
    new.games_team1 := null;
    new.games_team2 := null;
    return new;
  end if;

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
