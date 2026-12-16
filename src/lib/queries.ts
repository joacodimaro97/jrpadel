import { createClient } from "@/lib/supabase/server";
import { argentinaNow, timeToMinutes } from "@/lib/time";
import type {
  Match,
  ScoringConfig,
  Standing,
  Team,
  TeamPair,
  TournamentConfig,
  Zone,
} from "@/lib/types";
import { getMatchStatus } from "@/lib/types";

const MATCH_SELECT = `
  *,
  team1:teams!matches_team1_id_fkey(*),
  team2:teams!matches_team2_id_fkey(*),
  zone:zones(*),
  winner:teams!matches_winner_id_fkey(*)
`;

export async function getZones(): Promise<Zone[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("zones").select("*").order("name");
  if (error) throw error;
  return (data ?? []).map((z) => ({
    ...z,
    slot_count: (z.slot_count ?? 4) as 3 | 4,
    pairings: (z.pairings ?? []) as Zone["pairings"],
  })) as Zone[];
}

export async function getTeams(): Promise<Team[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teams")
    .select("*, zone:zones(*)")
    .order("zone_id", { ascending: true })
    .order("seed", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Team[];
}

export async function getTeamPairs(): Promise<TeamPair[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_pairs")
    .select("*, team:teams(*, zone:zones(*))")
    .order("category", { ascending: true })
    .order("branch", { ascending: true });
  if (error) throw error;
  return (data ?? []) as TeamPair[];
}

export async function getMatches(): Promise<Match[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_SELECT)
    .order("match_date", { ascending: true })
    .order("start_time", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((m) => ({
    ...m,
    phase: m.phase ?? "zona",
    bracket_stage: m.bracket_stage ?? null,
    is_bye: Boolean(m.is_bye),
    is_live: m.is_live === true,
  })) as Match[];
}

export async function getMatchById(id: string): Promise<Match | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    ...data,
    phase: data.phase ?? "zona",
    bracket_stage: data.bracket_stage ?? null,
    is_bye: Boolean(data.is_bye),
    is_live: data.is_live === true,
  } as Match;
}

export async function getStandings(): Promise<Standing[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("standings").select("*");
  if (error) throw error;
  return (data ?? []) as Standing[];
}

export async function getScoringConfig(): Promise<ScoringConfig> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scoring_config")
    .select("*")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data as ScoringConfig;
}

export async function getTournamentConfig(): Promise<TournamentConfig> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tournament_config")
    .select("*")
    .eq("id", 1)
    .single();
  if (error) throw error;
  return data as TournamentConfig;
}

export async function getDashboardStats() {
  const matches = await getMatches();
  // Vercel corre en UTC; los horarios del torneo son hora Argentina
  const { date: today, minutes: currentMinutes } = argentinaNow();

  let programados = 0;
  let pendientes = 0;
  let finalizados = 0;
  let enJuego = 0;

  for (const m of matches) {
    const status = getMatchStatus(m);
    if (status === "finalizado" || status === "bye") finalizados += 1;
    else if (status === "en_juego") enJuego += 1;
    else if (status === "pendiente") pendientes += 1;
    else programados += 1;
  }

  const upcoming = matches
    .filter((m) => {
      const status = getMatchStatus(m);
      if (status === "finalizado" || status === "bye") return false;
      if (status === "en_juego") return true;
      if (m.match_date > today) return true;
      if (m.match_date < today) return false;
      return timeToMinutes(m.start_time) >= currentMinutes;
    })
    .sort((a, b) => {
      const aLive = getMatchStatus(a) === "en_juego" ? 0 : 1;
      const bLive = getMatchStatus(b) === "en_juego" ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return `${a.match_date}${a.start_time}`.localeCompare(
        `${b.match_date}${b.start_time}`
      );
    })
    .slice(0, 6);

  return {
    total: matches.length,
    programados,
    pendientes,
    finalizados,
    enJuego,
    upcoming,
    teamsCount: new Set(matches.flatMap((m) => [m.team1_id, m.team2_id].filter(Boolean))).size,
  };
}
