import {
  classifyExpectedSlot,
  classifyExpectedSlots,
} from "@/lib/match-schedule";
import { argentinaNow } from "@/lib/time";
import {
  computeZoneStandings,
  findZoneByPlace,
  pickTwoZones,
} from "@/lib/zone-standings";
import {
  BRANCHES,
  CATEGORIES,
  type Branch,
  type Category,
  type Match,
  type Team,
  type TeamPair,
  type Zone,
  type ZoneStandingRow,
} from "@/lib/types";

export type PhaseProgress = {
  /** Partidos esperados en esta fase */
  total: number;
  /** Con resultado (o bye) */
  played: number;
  /** En juego o con fecha ≥ hoy, sin resultado */
  scheduled: number;
  /** Falta crear o reprogramar (no hay partido activo a futuro) */
  unscheduled: number;
  /** Por disputar = total - played */
  remaining: number;
};

export type MatchProgress = {
  zone: PhaseProgress;
  gold: PhaseProgress;
  silver: PhaseProgress;
};

const MATCHES_PER_CUP = 4; // 2 semis + final + perdedores

function emptyPhase(): PhaseProgress {
  return {
    total: 0,
    played: 0,
    scheduled: 0,
    unscheduled: 0,
    remaining: 0,
  };
}

function sumPhase(
  played: number,
  scheduled: number,
  unscheduled: number
): PhaseProgress {
  const total = played + scheduled + unscheduled;
  return {
    total,
    played,
    scheduled,
    unscheduled,
    remaining: scheduled + unscheduled,
  };
}

function hasPairInZone(
  zoneTeams: Team[],
  pairKeys: Set<string>,
  category: Category,
  branch: Branch
): boolean {
  return zoneTeams.some((t) => pairKeys.has(`${t.id}|${category}|${branch}`));
}

function cupPoolIds(
  zoneARows: ZoneStandingRow[],
  zoneBRows: ZoneStandingRow[],
  cup: "oro" | "plata"
): Set<string> {
  const places = cup === "oro" ? ([1, 2] as const) : ([3, 4] as const);
  const ids = new Set<string>();
  for (const place of places) {
    const a = findZoneByPlace(zoneARows, place);
    const b = findZoneByPlace(zoneBRows, place);
    if (a) ids.add(a.team_id);
    if (b) ids.add(b.team_id);
  }
  return ids;
}

function bothInPool(m: Match, pool: Set<string>): boolean {
  return (
    !!m.team1_id &&
    !!m.team2_id &&
    pool.has(m.team1_id) &&
    pool.has(m.team2_id)
  );
}

/**
 * Recuento por slots esperados.
 *
 * “prog.” = en juego o fecha ≥ hoy sin resultado.
 * “sin prog.” = no hay partido activo a futuro (ni creado, o solo queda uno viejo).
 */
export function computeMatchProgress(params: {
  zones: Zone[];
  teams: Team[];
  pairs: TeamPair[];
  matches: Match[];
  today?: string;
}): MatchProgress {
  const { zones, teams, pairs, matches } = params;
  const today = params.today ?? argentinaNow().date;
  const zonesOf4 = zones.filter((z) => z.slot_count === 4);
  if (!zonesOf4.length) {
    return { zone: emptyPhase(), gold: emptyPhase(), silver: emptyPhase() };
  }

  const teamsByZone = new Map<string, Team[]>();
  for (const t of teams) {
    const list = teamsByZone.get(t.zone_id) ?? [];
    list.push(t);
    teamsByZone.set(t.zone_id, list);
  }

  const pairKeys = new Set(
    pairs.map((p) => `${p.team_id}|${p.category}|${p.branch}`)
  );

  // —— Zona: por cada zona×cat×rama → 1ª ronda + gan vs gan + perd vs perd ——
  let zonePlayed = 0;
  let zoneScheduled = 0;
  let zoneUnscheduled = 0;

  for (const zone of zonesOf4) {
    const zoneTeams = teamsByZone.get(zone.id) ?? [];
    if (!zoneTeams.length) continue;

    const firstRoundExpected = zone.pairings?.length || 2;

    for (const category of CATEGORIES) {
      for (const branch of BRANCHES) {
        if (!hasPairInZone(zoneTeams, pairKeys, category, branch)) continue;

        const groupMatches = matches.filter(
          (m) =>
            m.phase === "zona" &&
            m.zone_id === zone.id &&
            m.category === category &&
            m.branch === branch
        );

        const firstRound = groupMatches.filter((m) => !m.cross_rule);
        const first = classifyExpectedSlots(
          firstRound,
          firstRoundExpected,
          today
        );
        zonePlayed += first.played;
        zoneScheduled += first.scheduled;
        zoneUnscheduled += first.unscheduled;

        for (const rule of ["ganadores", "perdedores"] as const) {
          const crosses = groupMatches.filter((m) => m.cross_rule === rule);
          const slot = classifyExpectedSlot(crosses, today);
          if (slot === "played") zonePlayed += 1;
          else if (slot === "scheduled") zoneScheduled += 1;
          else zoneUnscheduled += 1;
        }
      }
    }
  }

  // —— Copas ——
  const { zoneA, zoneB } = pickTwoZones(zonesOf4);
  let goldPlayed = 0;
  let goldScheduled = 0;
  let goldUnscheduled = 0;
  let silverPlayed = 0;
  let silverScheduled = 0;
  let silverUnscheduled = 0;

  if (zoneA && zoneB) {
    const teamsA = teamsByZone.get(zoneA.id) ?? [];
    const teamsB = teamsByZone.get(zoneB.id) ?? [];

    for (const category of CATEGORIES) {
      for (const branch of BRANCHES) {
        const inA = hasPairInZone(teamsA, pairKeys, category, branch);
        const inB = hasPairInZone(teamsB, pairKeys, category, branch);
        if (!inA || !inB) continue;

        const zoneARows = computeZoneStandings({
          zone: zoneA,
          teams,
          pairs,
          matches,
          category,
          branch,
        });
        const zoneBRows = computeZoneStandings({
          zone: zoneB,
          teams,
          pairs,
          matches,
          category,
          branch,
        });

        const goldPool = cupPoolIds(zoneARows, zoneBRows, "oro");
        const silverPool = cupPoolIds(zoneARows, zoneBRows, "plata");

        const llave = matches.filter(
          (m) =>
            m.phase === "llave" &&
            m.category === category &&
            m.branch === branch
        );

        // Sin clasificados aún: los 4 de cada copa quedan sin programar
        if (goldPool.size < 4) {
          goldUnscheduled += MATCHES_PER_CUP;
        } else {
          const goldMatches = llave.filter((m) => bothInPool(m, goldPool));
          // 4 slots: no podemos distinguir semis/final/perdedores sin labels;
          // contamos por cantidad de partidos del pool (misma lógica de cupos).
          const gold = classifyExpectedSlots(
            goldMatches,
            MATCHES_PER_CUP,
            today
          );
          goldPlayed += gold.played;
          goldScheduled += gold.scheduled;
          goldUnscheduled += gold.unscheduled;
        }

        if (silverPool.size < 4) {
          silverUnscheduled += MATCHES_PER_CUP;
        } else {
          const silverMatches = llave.filter((m) => bothInPool(m, silverPool));
          const silver = classifyExpectedSlots(
            silverMatches,
            MATCHES_PER_CUP,
            today
          );
          silverPlayed += silver.played;
          silverScheduled += silver.scheduled;
          silverUnscheduled += silver.unscheduled;
        }
      }
    }
  }

  return {
    zone: sumPhase(zonePlayed, zoneScheduled, zoneUnscheduled),
    gold: sumPhase(goldPlayed, goldScheduled, goldUnscheduled),
    silver: sumPhase(silverPlayed, silverScheduled, silverUnscheduled),
  };
}

/** @deprecated usar computeMatchProgress */
export function computeZoneMatchProgress(params: {
  zones: Zone[];
  teams: Team[];
  pairs: TeamPair[];
  matches: Match[];
}): PhaseProgress {
  return computeMatchProgress(params).zone;
}
