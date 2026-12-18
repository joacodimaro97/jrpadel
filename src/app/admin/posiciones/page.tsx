import { PageHeader } from "@/components/PageHeader";
import { StandingsTable } from "@/components/StandingsTable";
import { ZoneClassification } from "@/components/ZoneClassification";
import {
  getMatches,
  getScoringConfig,
  getStandings,
  getTeamPairs,
  getTeams,
  getZones,
} from "@/lib/queries";
import type {
  Match,
  ScoringConfig,
  Standing,
  Team,
  TeamPair,
  Zone,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminPosicionesPage() {
  let standings: Standing[] = [];
  let scoring: Pick<
    ScoringConfig,
    "points_win" | "points_loss" | "points_per_game"
  > = {
    points_win: 2,
    points_loss: 1,
    points_per_game: 0.5,
  };
  let zones: Zone[] = [];
  let teams: Team[] = [];
  let pairs: TeamPair[] = [];
  let matches: Match[] = [];

  try {
    const [s, c, z, t, p, m] = await Promise.all([
      getStandings(),
      getScoringConfig(),
      getZones(),
      getTeams(),
      getTeamPairs(),
      getMatches(),
    ]);
    standings = s;
    scoring = c;
    zones = z;
    teams = t;
    pairs = p;
    matches = m;
  } catch {
    // sin DB
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Clasificación"
          title="Tabla de posiciones"
          description={
            <>
              Suma de todas las categorías. Victoria{" "}
              <strong className="text-[var(--ink)]">
                {Number(scoring.points_win)}
              </strong>{" "}
              · Derrota{" "}
              <strong className="text-[var(--ink)]">
                {Number(scoring.points_loss)}
              </strong>{" "}
              · Game{" "}
              <strong className="text-[var(--ink)]">
                {Number(scoring.points_per_game)}
              </strong>
            </>
          }
        />
        <StandingsTable rows={standings} />
      </div>

      <ZoneClassification
        zones={zones}
        teams={teams}
        pairs={pairs}
        matches={matches}
      />
    </div>
  );
}
