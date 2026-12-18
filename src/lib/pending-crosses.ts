import { argentinaNow } from "@/lib/time";
import {
  classifyExpectedSlot,
  isMatchFinished,
} from "@/lib/match-schedule";
import type {
  Branch,
  Category,
  CrossRule,
  Match,
  Zone,
} from "@/lib/types";

export type PendingCrossSlot = {
  key: string;
  zone_id: string;
  zone_name: string;
  category: Category;
  branch: Branch;
  cross_rule: CrossRule;
  cross_label: string;
  source_a: Match;
  source_b: Match;
  team1_id: string | null;
  team2_id: string | null;
  /** Ambos lados conocidos por resultado de 1ª ronda */
  ready: boolean;
  /** true si hay partido viejo sin resultado (hay que reprogramar) */
  stale_match: boolean;
};

function matchWinnerId(m: Match): string | null {
  if (m.winner_id) return m.winner_id;
  if (m.is_bye && m.team1_id) return m.team1_id;
  if (m.games_team1 != null && m.games_team2 != null) {
    if (m.games_team1 > m.games_team2) return m.team1_id;
    if (m.games_team2 > m.games_team1) return m.team2_id;
  }
  return null;
}

function matchLoserId(m: Match): string | null {
  const winner = matchWinnerId(m);
  if (!winner) return null;
  if (m.is_bye) return null;
  if (winner === m.team1_id) return m.team2_id;
  if (winner === m.team2_id) return m.team1_id;
  return null;
}

function pickFromCross(rule: CrossRule, source: Match): string | null {
  return rule === "ganadores" ? matchWinnerId(source) : matchLoserId(source);
}

function isFirstRound(m: Match): boolean {
  return (
    m.phase === "zona" &&
    !m.cross_rule &&
    !!m.zone_id &&
    !m.is_bye
  );
}

function isCrossMatch(m: Match, rule: CrossRule): boolean {
  return m.phase === "zona" && m.cross_rule === rule && !!m.zone_id;
}

/**
 * Cruces gan vs gan / perd vs perd con 1ª ronda jugada y sin partido
 * activo a futuro (mismo criterio “sin prog.” del recuento).
 */
export function findPendingCrossSlots(params: {
  matches: Match[];
  zones: Zone[];
  today?: string;
}): PendingCrossSlot[] {
  const today = params.today ?? argentinaNow().date;
  const zonesOf4 = params.zones.filter((z) => z.slot_count === 4);
  if (!zonesOf4.length) return [];

  const zoneById = new Map(zonesOf4.map((z) => [z.id, z]));
  const pending: PendingCrossSlot[] = [];

  const firstByKey = new Map<string, Match[]>();
  for (const m of params.matches) {
    if (!isFirstRound(m) || !m.zone_id || !zoneById.has(m.zone_id)) continue;
    const key = `${m.zone_id}|${m.category}|${m.branch}`;
    const list = firstByKey.get(key) ?? [];
    list.push(m);
    firstByKey.set(key, list);
  }

  for (const [groupKey, firstRound] of firstByKey) {
    if (firstRound.length < 2) continue;

    const sorted = [...firstRound].sort((a, b) => {
      const aDone = isMatchFinished(a) ? 0 : 1;
      const bDone = isMatchFinished(b) ? 0 : 1;
      if (aDone !== bDone) return aDone - bDone;
      return `${a.match_date}${a.start_time}`.localeCompare(
        `${b.match_date}${b.start_time}`
      );
    });
    const sourceA = sorted[0];
    const sourceB = sorted[1];
    if (!isMatchFinished(sourceA) || !isMatchFinished(sourceB)) continue;

    const [zoneId, category, branch] = groupKey.split("|") as [
      string,
      Category,
      Branch,
    ];
    const zone = zoneById.get(zoneId);
    if (!zone) continue;

    for (const rule of ["ganadores", "perdedores"] as const) {
      const crosses = params.matches.filter(
        (m) =>
          isCrossMatch(m, rule) &&
          m.zone_id === zoneId &&
          m.category === category &&
          m.branch === branch
      );

      const slot = classifyExpectedSlot(crosses, today);
      // Solo listar lo que falta programar (sin partido activo a futuro)
      if (slot !== "unscheduled") continue;

      const team1_id = pickFromCross(rule, sourceA);
      const team2_id = pickFromCross(rule, sourceB);

      pending.push({
        key: `${groupKey}|${rule}`,
        zone_id: zoneId,
        zone_name: zone.name,
        category,
        branch,
        cross_rule: rule,
        cross_label:
          rule === "ganadores" ? "Ganador vs Ganador" : "Perdedor vs Perdedor",
        source_a: sourceA,
        source_b: sourceB,
        team1_id,
        team2_id,
        ready: Boolean(team1_id && team2_id),
        stale_match: crosses.length > 0,
      });
    }
  }

  return pending.sort((a, b) => {
    const byZone = a.zone_name.localeCompare(b.zone_name, "es");
    if (byZone !== 0) return byZone;
    const byCat = a.category.localeCompare(b.category);
    if (byCat !== 0) return byCat;
    const byBranch = a.branch.localeCompare(b.branch, "es");
    if (byBranch !== 0) return byBranch;
    return a.cross_rule.localeCompare(b.cross_rule);
  });
}
