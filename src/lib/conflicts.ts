import type { Match } from "@/lib/types";
import { intervalsOverlap, matchInterval } from "@/lib/time";

export type ScheduleConflict = {
  type: "horario" | "equipo";
  message: string;
  otherMatchId: string;
};

type MatchLike = Pick<
  Match,
  | "id"
  | "match_date"
  | "start_time"
  | "duration_minutes"
  | "team1_id"
  | "team2_id"
>;

export function findScheduleConflicts(
  candidate: MatchLike,
  existing: MatchLike[]
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const candidateInterval = matchInterval(
    candidate.start_time,
    candidate.duration_minutes
  );

  for (const other of existing) {
    if (other.id === candidate.id) continue;
    if (other.match_date !== candidate.match_date) continue;

    const otherInterval = matchInterval(other.start_time, other.duration_minutes);
    if (!intervalsOverlap(candidateInterval, otherInterval)) continue;

    conflicts.push({
      type: "horario",
      message: `Se superpone con otro partido a las ${other.start_time.slice(0, 5)} (${other.duration_minutes} min)`,
      otherMatchId: other.id,
    });

    const teams = [candidate.team1_id, candidate.team2_id].filter(Boolean);
    const otherTeams = [other.team1_id, other.team2_id].filter(Boolean);
    for (const teamId of teams) {
      if (otherTeams.includes(teamId)) {
        conflicts.push({
          type: "equipo",
          message: `Un equipo ya juega en el partido de las ${other.start_time.slice(0, 5)}`,
          otherMatchId: other.id,
        });
      }
    }
  }

  return conflicts;
}
