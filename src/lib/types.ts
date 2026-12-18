export const CATEGORIES = ["8VA", "7MA", "6TA", "+10"] as const;
export type Category = (typeof CATEGORIES)[number];

export const BRANCHES = ["Damas", "Caballeros"] as const;
export type Branch = (typeof BRANCHES)[number];

export const CROSS_RULES = ["ganadores", "perdedores"] as const;
export type CrossRule = (typeof CROSS_RULES)[number];

export const MATCH_PHASES = ["zona", "llave"] as const;
export type MatchPhase = (typeof MATCH_PHASES)[number];

export const BRACKET_STAGES = [
  "octavos",
  "cuartos",
  "semifinal",
  "final",
] as const;
export type BracketStage = (typeof BRACKET_STAGES)[number];

export const BRACKET_STAGE_LABELS: Record<BracketStage, string> = {
  octavos: "Octavos",
  cuartos: "Cuartos",
  semifinal: "Semifinal",
  final: "Final",
};

export type ZonePairing = {
  seed_a: number;
  seed_b: number;
};

export type Zone = {
  id: string;
  name: string;
  slot_count: 3 | 4;
  pairings: ZonePairing[];
  created_at: string;
};

export type Team = {
  id: string;
  name: string;
  zone_id: string;
  seed: number;
  created_at: string;
  zone?: Zone | null;
};

export type TeamPair = {
  id: string;
  team_id: string;
  category: Category;
  branch: Branch;
  player1_name: string;
  player2_name: string;
  created_at: string;
  updated_at: string;
  team?: Team | null;
};

export type ScoringConfig = {
  id: number;
  points_win: number;
  points_loss: number;
  points_per_game: number;
  updated_at: string;
};

export type TournamentConfig = {
  id: number;
  name: string;
  bracket_start: BracketStage;
  updated_at: string;
};

export type Match = {
  id: string;
  match_date: string;
  start_time: string;
  duration_minutes: number;
  category: Category;
  branch: Branch;
  team1_id: string | null;
  team2_id: string | null;
  zone_id: string | null;
  label: string | null;
  phase: MatchPhase;
  bracket_stage: BracketStage | null;
  is_bye: boolean;
  is_live: boolean;
  source_match_a_id: string | null;
  source_match_b_id: string | null;
  cross_rule: CrossRule | null;
  games_team1: number | null;
  games_team2: number | null;
  winner_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  team1?: Team | null;
  team2?: Team | null;
  zone?: Zone | null;
  winner?: Team | null;
};

export type Standing = {
  team_id: string;
  team_name: string;
  zone_name: string;
  matches_won: number;
  matches_lost: number;
  games_won: number;
  points_from_matches: number;
  points_from_games: number;
  total_points: number;
};

export type TiebreakReason =
  | "head_to_head"
  | "games_for"
  | "games_against"
  | "draw";

/** Fila de clasificación de zona por pareja (categoría + rama) */
export type ZoneStandingRow = {
  team_id: string;
  team_name: string;
  zone_id: string;
  zone_name: string;
  pair_names: string;
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  games_for: number;
  games_against: number;
  games_diff: number;
  /** null si aún no jugó los 2 partidos de zona */
  position: 1 | 2 | 3 | 4 | null;
  status: "complete" | "missing_one" | "no_matches";
  /** Criterio aplicado cuando hubo igualdad en diferencia de games */
  tiebreak?: TiebreakReason | null;
};

export type CupSide = {
  team_id: string | null;
  team_name: string | null;
  pair_names: string | null;
  zone_name: string | null;
  position: number | null;
  label: string;
};

export type CupMatchup = {
  id: string;
  stage: "semifinal" | "final" | "perdedores";
  label: string;
  side_a: CupSide;
  side_b: CupSide;
  /** Games del partido (oro: semis/final 9, perdedores 6; plata: todo 6) */
  games_to: 9 | 6;
};

export type CupBracket = {
  cup: "oro" | "plata";
  games_to: 9 | 6;
  semis: [CupMatchup, CupMatchup];
  final: CupMatchup;
  /** 3º puesto: perdedores de las semis */
  losers: CupMatchup;
};

export type CupPodiumPlace = 1 | 2 | 3 | 4;

export type CupPodiumRow = {
  place: CupPodiumPlace;
  place_label: string;
  team_id: string | null;
  team_name: string | null;
  pair_names: string | null;
  zone_name: string | null;
  status: "defined" | "pending";
};

export type CupPodium = {
  cup: "oro" | "plata";
  rows: CupPodiumRow[];
};

export type MatchStatus =
  | "en_juego"
  | "programado"
  | "pendiente"
  | "finalizado"
  | "bye";

export function getMatchStatus(
  match: Pick<
    Match,
    | "games_team1"
    | "games_team2"
    | "team1_id"
    | "team2_id"
    | "is_bye"
    | "is_live"
    | "winner_id"
  >
): MatchStatus {
  if (match.is_bye) return "bye";
  if (match.games_team1 != null && match.games_team2 != null) return "finalizado";
  // Solo si el admin lo marcó a mano (nunca por estar pendiente/programado)
  if (match.is_live === true) return "en_juego";
  if (!match.team1_id || !match.team2_id) return "pendiente";
  return "programado";
}

export function defaultPairings(slotCount: 3 | 4): ZonePairing[] {
  if (slotCount === 3) {
    return [
      { seed_a: 1, seed_b: 2 },
      { seed_a: 2, seed_b: 3 },
      { seed_a: 1, seed_b: 3 },
    ];
  }
  return [
    { seed_a: 1, seed_b: 4 },
    { seed_a: 2, seed_b: 3 },
  ];
}

export function pairingLabel(p: ZonePairing): string {
  return `${p.seed_a} vs ${p.seed_b}`;
}

/** Etapas disponibles según desde dónde arranca la llave */
export function availableBracketStages(start: BracketStage): BracketStage[] {
  const idx = BRACKET_STAGES.indexOf(start);
  return BRACKET_STAGES.slice(idx);
}
