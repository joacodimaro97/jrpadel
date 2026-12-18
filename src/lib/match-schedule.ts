import { getMatchStatus, type Match } from "@/lib/types";

/** Partido con resultado cargado o bye. */
export function isMatchFinished(m: Match): boolean {
  const status = getMatchStatus(m);
  return status === "finalizado" || status === "bye";
}

/**
 * Partido activo en el calendario: en juego, o aún no jugado con fecha ≥ hoy.
 * Un partido viejo sin resultado NO cuenta como programado.
 */
export function isActivelyScheduled(m: Match, today: string): boolean {
  if (isMatchFinished(m)) return false;
  if (getMatchStatus(m) === "en_juego") return true;
  return m.match_date >= today;
}

/** Clasifica un “slot” esperado (p. ej. un cruce) según sus partidos. */
export function classifyExpectedSlot(
  matches: Match[],
  today: string
): "played" | "scheduled" | "unscheduled" {
  if (matches.some(isMatchFinished)) return "played";
  if (matches.some((m) => isActivelyScheduled(m, today))) return "scheduled";
  return "unscheduled";
}

/**
 * Varios slots del mismo tipo (p. ej. 2 de 1ª ronda).
 * Prioriza jugados, luego programados activos; el resto queda sin programar.
 */
export function classifyExpectedSlots(
  matches: Match[],
  expected: number,
  today: string
): { played: number; scheduled: number; unscheduled: number } {
  const finished = matches.filter(isMatchFinished).length;
  const active = matches.filter((m) => isActivelyScheduled(m, today)).length;
  const played = Math.min(finished, expected);
  const scheduled = Math.min(active, Math.max(0, expected - played));
  const unscheduled = Math.max(0, expected - played - scheduled);
  return { played, scheduled, unscheduled };
}
