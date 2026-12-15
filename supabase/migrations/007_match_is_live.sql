-- Marca manual "en juego" para que el público vea partidos en curso
alter table public.matches
  add column if not exists is_live boolean not null default false;

create index if not exists matches_is_live_idx
  on public.matches (is_live)
  where is_live = true;
