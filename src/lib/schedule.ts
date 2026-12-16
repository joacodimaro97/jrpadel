import type { Match } from "@/lib/types";
import {
  intervalsOverlap,
  matchInterval,
  minutesToTime,
  timeToMinutes,
} from "@/lib/time";

export type ScheduleSlot = {
  start: string;
  end: string;
  startMin: number;
  endMin: number;
  free: boolean;
  matches: Match[];
};

/** Genera casillas de horario para un día y marca cuáles están libres. */
export function buildDaySlots(
  matches: Match[],
  date: string,
  dayStart: string,
  dayEnd: string,
  slotMinutes: number
): ScheduleSlot[] {
  const duration = Math.max(10, Math.min(180, Math.floor(slotMinutes) || 40));
  const startMin = timeToMinutes(dayStart);
  const endMin = timeToMinutes(dayEnd);
  if (!date || endMin <= startMin) return [];

  const dayMatches = matches
    .filter((m) => m.match_date === date)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const slots: ScheduleSlot[] = [];
  for (let t = startMin; t + duration <= endMin; t += duration) {
    const interval = { start: t, end: t + duration };
    const overlapping = dayMatches.filter((m) =>
      intervalsOverlap(interval, matchInterval(m.start_time, m.duration_minutes))
    );
    slots.push({
      start: minutesToTime(t),
      end: minutesToTime(t + duration),
      startMin: t,
      endMin: t + duration,
      free: overlapping.length === 0,
      matches: overlapping,
    });
  }
  return slots;
}

/** Fechas con partidos desde hoy en adelante (sin días pasados). */
export function scheduleDates(matches: Match[], today: string): string[] {
  const set = new Set(
    matches.map((m) => m.match_date).filter((d) => d >= today)
  );
  set.add(today);
  return [...set].sort((a, b) => a.localeCompare(b));
}
