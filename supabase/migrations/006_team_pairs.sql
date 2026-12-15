-- Parejas: 2 jugadores por equipo + categoría + rama
create table if not exists public.team_pairs (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  category public.category not null,
  branch public.branch not null,
  player1_name text not null,
  player2_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_pairs_names_not_empty check (
    length(trim(player1_name)) > 0 and length(trim(player2_name)) > 0
  ),
  constraint team_pairs_unique unique (team_id, category, branch)
);

create index if not exists team_pairs_team_id_idx on public.team_pairs (team_id);

drop trigger if exists team_pairs_set_updated_at on public.team_pairs;
create trigger team_pairs_set_updated_at
before update on public.team_pairs
for each row execute function public.set_updated_at();

alter table public.team_pairs enable row level security;

drop policy if exists "team_pairs_select_public" on public.team_pairs;
drop policy if exists "team_pairs_write_admin" on public.team_pairs;

create policy "team_pairs_select_public" on public.team_pairs
  for select using (true);

create policy "team_pairs_write_admin" on public.team_pairs
  for all using (public.is_admin()) with check (public.is_admin());

grant select on public.team_pairs to anon, authenticated;
grant all on public.team_pairs to authenticated;
