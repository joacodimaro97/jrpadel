import {
  buildCupBrackets,
  computeZoneStandings,
  pickTwoZones,
} from "@/lib/zone-standings";
import type {
  Branch,
  BracketStage,
  Category,
  CrossRule,
  CupBracket,
  CupSide,
  Match,
  Team,
  TeamPair,
  Zone,
} from "@/lib/types";

export const CUPS = ["oro", "plata"] as const;
export type Cup = (typeof CUPS)[number];

export const CUP_LABELS: Record<Cup, string> = {
  oro: "Copa de oro",
  plata: "Copa de plata",
};

export const CUP_SLOTS = ["semi1", "semi2", "final", "perdedores"] as const;
export type CupSlot = (typeof CUP_SLOTS)[number];

export const CUP_SLOT_LABELS: Record<CupSlot, string> = {
  semi1: "Semifinal 1",
  semi2: "Semifinal 2",
  final: "Final",
  perdedores: "Partido de perdedores",
};

export function cupMatchLabel(cup: Cup, slot: CupSlot): string {
  return `${CUP_LABELS[cup]} · ${CUP_SLOT_LABELS[slot]}`;
}

/** El partido de perdedores se guarda como etapa "final" (mismo día de definición). */
export function cupSlotStage(slot: CupSlot): BracketStage {
  return slot === "semi1" || slot === "semi2" ? "semifinal" : "final";
}

export function cupSlotCrossRule(slot: CupSlot): CrossRule | null {
  if (slot === "final") return "ganadores";
  if (slot === "perdedores") return "perdedores";
  return null;
}

export type CupContext = {
  ready: boolean;
  brackets: Record<Cup, CupBracket>;
};

export function buildCupContext(params: {
  zones: Zone[];
  teams: Team[];
  pairs: TeamPair[];
  matches: Match[];
  category: Category;
  branch: Branch;
}): CupContext {
  const { zones, teams, pairs, matches, category, branch } = params;
  const { zoneA, zoneB } = pickTwoZones(zones);

  const rowsFor = (zone: Zone | null) =>
    zone
      ? computeZoneStandings({ zone, teams, pairs, matches, category, branch })
      : [];

  const { gold, silver } = buildCupBrackets({
    zoneARows: rowsFor(zoneA),
    zoneBRows: rowsFor(zoneB),
    zoneAName: zoneA?.name,
    zoneBName: zoneB?.name,
  });

  return {
    ready: Boolean(zoneA && zoneB),
    brackets: { oro: gold, plata: silver },
  };
}

/** Las 4 parejas que juegan la copa (las que ya tienen posición definida). */
export function cupSides(bracket: CupBracket): CupSide[] {
  return bracket.semis.flatMap((s) => [s.side_a, s.side_b]);
}

function sameTeams(m: Match, a: string | null, b: string | null): boolean {
  if (!a || !b || !m.team1_id || !m.team2_id) return false;
  return (
    (m.team1_id === a && m.team2_id === b) ||
    (m.team1_id === b && m.team2_id === a)
  );
}

/**
 * Identifica a qué copa y cruce pertenece un partido de llave.
 * Primero por etiqueta; si no, por los equipos de las semis.
 */
export function detectCupSlot(
  m: Match,
  ctx: CupContext
): { cup: Cup; slot: CupSlot } | null {
  if (m.phase !== "llave") return null;

  for (const cup of CUPS) {
    for (const slot of CUP_SLOTS) {
      if (m.label === cupMatchLabel(cup, slot)) return { cup, slot };
    }
  }

  for (const cup of CUPS) {
    const [s1, s2] = ctx.brackets[cup].semis;
    if (sameTeams(m, s1.side_a.team_id, s1.side_b.team_id)) {
      return { cup, slot: "semi1" };
    }
    if (sameTeams(m, s2.side_a.team_id, s2.side_b.team_id)) {
      return { cup, slot: "semi2" };
    }
  }

  return null;
}

/** Partidos de llave de una copa en la categoría y rama dadas. */
export function cupMatches(params: {
  matches: Match[];
  ctx: CupContext;
  cup: Cup;
  category: Category;
  branch: Branch;
}): Array<{ match: Match; slot: CupSlot }> {
  const { matches, ctx, cup, category, branch } = params;
  const out: Array<{ match: Match; slot: CupSlot }> = [];
  for (const m of matches) {
    if (m.phase !== "llave") continue;
    if (m.category !== category || m.branch !== branch) continue;
    const found = detectCupSlot(m, ctx);
    if (found?.cup === cup) out.push({ match: m, slot: found.slot });
  }
  return out;
}
