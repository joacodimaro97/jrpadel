import { formatPairNames, findPair } from "@/lib/pairs";
import type {
  Branch,
  Category,
  CupBracket,
  CupMatchup,
  CupPodium,
  CupPodiumPlace,
  CupPodiumRow,
  CupSide,
  Match,
  Team,
  TeamPair,
  TiebreakReason,
  Zone,
  ZoneStandingRow,
} from "@/lib/types";
import { getMatchStatus } from "@/lib/types";

const PLACE_LABELS: Record<CupPodiumPlace, string> = {
  1: "Campeón",
  2: "Subcampeón",
  3: "3º puesto",
  4: "4º puesto",
};

const REQUIRED_ZONE_MATCHES = 2;

type MutableStats = {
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
};

function emptySide(label: string): CupSide {
  return {
    team_id: null,
    team_name: null,
    pair_names: null,
    zone_name: null,
    position: null,
    label,
  };
}

function sideFromRow(row: ZoneStandingRow | undefined, label: string): CupSide {
  if (!row || row.position == null) return emptySide(label);
  return {
    team_id: row.team_id,
    team_name: row.team_name,
    pair_names: row.pair_names,
    zone_name: row.zone_name,
    position: row.position,
    label,
  };
}

function headToHeadWinner(
  aId: string,
  bId: string,
  zoneMatches: Match[]
): string | null {
  const direct = zoneMatches.find(
    (m) =>
      ((m.team1_id === aId && m.team2_id === bId) ||
        (m.team1_id === bId && m.team2_id === aId)) &&
      m.winner_id != null
  );
  return direct?.winner_id ?? null;
}

function compareWithTiebreak(
  a: MutableStats,
  b: MutableStats,
  zoneMatches: Match[]
): { order: number; reason: TiebreakReason | null } {
  if (b.matches_won !== a.matches_won) {
    return { order: b.matches_won - a.matches_won, reason: null };
  }
  const diffA = a.games_for - a.games_against;
  const diffB = b.games_for - b.games_against;
  if (diffB !== diffA) {
    return { order: diffB - diffA, reason: null };
  }

  // Igualdad en PG y diferencia de games:
  // 1) Partido entre sí
  const h2h = headToHeadWinner(a.team_id, b.team_id, zoneMatches);
  if (h2h === a.team_id) return { order: -1, reason: "head_to_head" };
  if (h2h === b.team_id) return { order: 1, reason: "head_to_head" };

  // 2) Más games a favor
  if (b.games_for !== a.games_for) {
    return { order: b.games_for - a.games_for, reason: "games_for" };
  }

  // 3) Menos games en contra
  if (a.games_against !== b.games_against) {
    return { order: a.games_against - b.games_against, reason: "games_against" };
  }

  // 4) Igualdad total → sorteo del organizador
  return {
    order: a.pair_names.localeCompare(b.pair_names, "es"),
    reason: "draw",
  };
}

function assignPositions(
  rows: MutableStats[],
  zoneMatches: Match[]
): ZoneStandingRow[] {
  const complete = rows
    .filter((r) => r.matches_played >= REQUIRED_ZONE_MATCHES)
    .sort((a, b) => compareWithTiebreak(a, b, zoneMatches).order);

  // Detectar si pares consecutivos empataron en PG y diferencia de games
  const tiebreaks = new Map<string, TiebreakReason>();
  for (let i = 0; i < complete.length - 1; i++) {
    const a = complete[i];
    const b = complete[i + 1];
    const { reason } = compareWithTiebreak(a, b, zoneMatches);
    if (reason === "draw") {
      tiebreaks.set(a.team_id, reason);
      tiebreaks.set(b.team_id, reason);
    } else if (reason) {
      tiebreaks.set(a.team_id, reason);
    }
  }

  const incomplete = rows
    .filter((r) => r.matches_played < REQUIRED_ZONE_MATCHES)
    .sort((a, b) => {
      if (b.matches_played !== a.matches_played) {
        return b.matches_played - a.matches_played;
      }
      return a.pair_names.localeCompare(b.pair_names, "es");
    });

  const ranked: ZoneStandingRow[] = complete.map((r, index) => {
    const position = (index + 1) as 1 | 2 | 3 | 4;
    return {
      ...r,
      games_diff: r.games_for - r.games_against,
      position: position <= 4 ? position : null,
      status: "complete",
      tiebreak: tiebreaks.get(r.team_id) ?? null,
    };
  });

  const pending: ZoneStandingRow[] = incomplete.map((r) => ({
    ...r,
    games_diff: r.games_for - r.games_against,
    position: null,
    status: r.matches_played === 1 ? "missing_one" : "no_matches",
    tiebreak: null,
  }));

  return [...ranked, ...pending];
}

/** Clasificación de una zona para categoría + rama. */
export function computeZoneStandings(params: {
  zone: Zone;
  teams: Team[];
  pairs: TeamPair[];
  matches: Match[];
  category: Category;
  branch: Branch;
}): ZoneStandingRow[] {
  const { zone, teams, pairs, matches, category, branch } = params;

  const zoneTeams = teams.filter((t) => t.zone_id === zone.id);
  const stats = new Map<string, MutableStats>();

  for (const team of zoneTeams) {
    const pair = findPair(pairs, team.id, category, branch);
    if (!pair) continue;
    stats.set(team.id, {
      team_id: team.id,
      team_name: team.name,
      zone_id: zone.id,
      zone_name: zone.name,
      pair_names: formatPairNames(pair) ?? team.name,
      matches_played: 0,
      matches_won: 0,
      matches_lost: 0,
      games_for: 0,
      games_against: 0,
    });
  }

  const zoneMatches = matches.filter((m) => {
    if (m.phase !== "zona") return false;
    if (m.category !== category || m.branch !== branch) return false;
    if (m.zone_id !== zone.id) return false;
    if (getMatchStatus(m) !== "finalizado") return false;
    if (m.is_bye) return false;
    return true;
  });

  for (const m of zoneMatches) {
    const sides: Array<{
      teamId: string | null;
      gf: number;
      ga: number;
      won: boolean;
    }> = [
      {
        teamId: m.team1_id,
        gf: m.games_team1 ?? 0,
        ga: m.games_team2 ?? 0,
        won: m.winner_id != null && m.winner_id === m.team1_id,
      },
      {
        teamId: m.team2_id,
        gf: m.games_team2 ?? 0,
        ga: m.games_team1 ?? 0,
        won: m.winner_id != null && m.winner_id === m.team2_id,
      },
    ];

    for (const side of sides) {
      if (!side.teamId) continue;
      const row = stats.get(side.teamId);
      if (!row) continue;
      row.matches_played += 1;
      row.games_for += side.gf;
      row.games_against += side.ga;
      if (side.won) row.matches_won += 1;
      else row.matches_lost += 1;
    }
  }

  return assignPositions([...stats.values()], zoneMatches);
}

export function findZoneByPlace(
  rows: ZoneStandingRow[],
  place: 1 | 2 | 3 | 4
): ZoneStandingRow | undefined {
  return rows.find((r) => r.position === place);
}

function makeSemi(
  id: string,
  label: string,
  a: CupSide,
  b: CupSide,
  games_to: 9 | 6
): CupMatchup {
  return {
    id,
    stage: "semifinal",
    label,
    side_a: a,
    side_b: b,
    games_to,
  };
}

function makeFinalPlaceholder(
  cup: "oro" | "plata",
  games_to: 9 | 6
): CupMatchup {
  return {
    id: `${cup}-final`,
    stage: "final",
    label: "Final",
    side_a: emptySide("Ganador P1"),
    side_b: emptySide("Ganador P2"),
    games_to,
  };
}

function makeLosersPlaceholder(
  cup: "oro" | "plata",
  games_to: 9 | 6
): CupMatchup {
  return {
    id: `${cup}-perdedores`,
    stage: "perdedores",
    label: "Partido de perdedores",
    side_a: emptySide("Perdedor P1"),
    side_b: emptySide("Perdedor P2"),
    games_to,
  };
}

/** Cruces de copa asumiendo exactamente 2 zonas (A = primera, B = segunda por nombre). */
export function buildCupBrackets(params: {
  zoneARows: ZoneStandingRow[];
  zoneBRows: ZoneStandingRow[];
  zoneAName?: string;
  zoneBName?: string;
}): { gold: CupBracket; silver: CupBracket } {
  const {
    zoneARows,
    zoneBRows,
    zoneAName = "Zona A",
    zoneBName = "Zona B",
  } = params;

  const a1 = findZoneByPlace(zoneARows, 1);
  const a2 = findZoneByPlace(zoneARows, 2);
  const a3 = findZoneByPlace(zoneARows, 3);
  const a4 = findZoneByPlace(zoneARows, 4);
  const b1 = findZoneByPlace(zoneBRows, 1);
  const b2 = findZoneByPlace(zoneBRows, 2);
  const b3 = findZoneByPlace(zoneBRows, 3);
  const b4 = findZoneByPlace(zoneBRows, 4);

  const gold: CupBracket = {
    cup: "oro",
    games_to: 9,
    semis: [
      makeSemi(
        "oro-semi-1",
        "Semifinal 1",
        sideFromRow(a1, `1º ${zoneAName}`),
        sideFromRow(b2, `2º ${zoneBName}`),
        9
      ),
      makeSemi(
        "oro-semi-2",
        "Semifinal 2",
        sideFromRow(a2, `2º ${zoneAName}`),
        sideFromRow(b1, `1º ${zoneBName}`),
        9
      ),
    ],
    final: makeFinalPlaceholder("oro", 9),
    // En oro, el partido de perdedores es a 6
    losers: makeLosersPlaceholder("oro", 6),
  };

  const silver: CupBracket = {
    cup: "plata",
    games_to: 6,
    semis: [
      makeSemi(
        "plata-semi-1",
        "Semifinal 1",
        sideFromRow(a3, `3º ${zoneAName}`),
        sideFromRow(b4, `4º ${zoneBName}`),
        6
      ),
      makeSemi(
        "plata-semi-2",
        "Semifinal 2",
        sideFromRow(a4, `4º ${zoneAName}`),
        sideFromRow(b3, `3º ${zoneBName}`),
        6
      ),
    ],
    final: makeFinalPlaceholder("plata", 6),
    losers: makeLosersPlaceholder("plata", 6),
  };

  return { gold, silver };
}

/** Ordena zonas por nombre; las dos primeras son A y B. */
export function pickTwoZones(zones: Zone[]): {
  zoneA: Zone | null;
  zoneB: Zone | null;
} {
  const sorted = [...zones].sort((a, b) => a.name.localeCompare(b.name, "es"));
  return {
    zoneA: sorted[0] ?? null,
    zoneB: sorted[1] ?? null,
  };
}

function pendingRow(place: CupPodiumPlace): CupPodiumRow {
  return {
    place,
    place_label: PLACE_LABELS[place],
    team_id: null,
    team_name: null,
    pair_names: null,
    zone_name: null,
    status: "pending",
  };
}

function rowFromStanding(
  place: CupPodiumPlace,
  standing: ZoneStandingRow | undefined
): CupPodiumRow {
  if (!standing) return pendingRow(place);
  return {
    place,
    place_label: PLACE_LABELS[place],
    team_id: standing.team_id,
    team_name: standing.team_name,
    pair_names: standing.pair_names,
    zone_name: standing.zone_name,
    status: "defined",
  };
}

function cupPool(
  zoneARows: ZoneStandingRow[],
  zoneBRows: ZoneStandingRow[],
  cup: "oro" | "plata"
): Map<string, ZoneStandingRow> {
  const places =
    cup === "oro"
      ? ([1, 2] as const)
      : ([3, 4] as const);
  const map = new Map<string, ZoneStandingRow>();
  for (const place of places) {
    const a = findZoneByPlace(zoneARows, place);
    const b = findZoneByPlace(zoneBRows, place);
    if (a) map.set(a.team_id, a);
    if (b) map.set(b.team_id, b);
  }
  return map;
}

function isFinishedMatch(m: Match): boolean {
  return getMatchStatus(m) === "finalizado" && !m.is_bye;
}

function bothInPool(m: Match, pool: Map<string, ZoneStandingRow>): boolean {
  return (
    !!m.team1_id &&
    !!m.team2_id &&
    pool.has(m.team1_id) &&
    pool.has(m.team2_id)
  );
}

function loserId(m: Match): string | null {
  if (!m.winner_id || !m.team1_id || !m.team2_id) return null;
  return m.winner_id === m.team1_id ? m.team2_id : m.team1_id;
}

function labelLooksLikeLosers(label: string | null): boolean {
  if (!label) return false;
  return /perdedor/i.test(label);
}

/**
 * Resuelve campeón / sub / 3º / 4º a partir de final y partido de perdedores
 * de llave, filtrando por el pool de clasificados de esa copa.
 */
export function resolveCupPodium(params: {
  cup: "oro" | "plata";
  zoneARows: ZoneStandingRow[];
  zoneBRows: ZoneStandingRow[];
  matches: Match[];
  category: Category;
  branch: Branch;
}): CupPodium {
  const { cup, zoneARows, zoneBRows, matches, category, branch } = params;
  const pool = cupPool(zoneARows, zoneBRows, cup);

  const empty: CupPodium = {
    cup,
    rows: [1, 2, 3, 4].map((p) => pendingRow(p as CupPodiumPlace)),
  };

  if (pool.size < 4) return empty;

  const llave = matches.filter(
    (m) =>
      m.phase === "llave" &&
      m.category === category &&
      m.branch === branch &&
      bothInPool(m, pool)
  );

  const finalMatch =
    llave.find(
      (m) =>
        m.bracket_stage === "final" &&
        !labelLooksLikeLosers(m.label) &&
        isFinishedMatch(m)
    ) ?? null;

  const semiFinished = llave.filter(
    (m) => m.bracket_stage === "semifinal" && isFinishedMatch(m)
  );

  const semiLoserIds = new Set(
    semiFinished.map(loserId).filter((id): id is string => !!id)
  );

  const losersMatch =
    llave.find(
      (m) => isFinishedMatch(m) && labelLooksLikeLosers(m.label)
    ) ??
    llave.find(
      (m) =>
        isFinishedMatch(m) &&
        m.bracket_stage !== "final" &&
        m.id !== finalMatch?.id &&
        !!m.team1_id &&
        !!m.team2_id &&
        semiLoserIds.has(m.team1_id) &&
        semiLoserIds.has(m.team2_id)
    ) ??
    null;

  const rows: CupPodiumRow[] = [
    pendingRow(1),
    pendingRow(2),
    pendingRow(3),
    pendingRow(4),
  ];

  if (finalMatch?.winner_id) {
    const champ = pool.get(finalMatch.winner_id);
    const subId = loserId(finalMatch);
    const sub = subId ? pool.get(subId) : undefined;
    rows[0] = rowFromStanding(1, champ);
    rows[1] = rowFromStanding(2, sub);
  }

  if (losersMatch?.winner_id) {
    const third = pool.get(losersMatch.winner_id);
    const fourthId = loserId(losersMatch);
    const fourth = fourthId ? pool.get(fourthId) : undefined;
    rows[2] = rowFromStanding(3, third);
    rows[3] = rowFromStanding(4, fourth);
  }

  return { cup, rows };
}
