import { PageHeader } from "@/components/PageHeader";
import { ResultadosView } from "@/components/ResultadosView";
import {
  getMatches,
  getScoringConfig,
  getTeamPairs,
  getTeams,
  getZones,
} from "@/lib/queries";
import {
  getMatchStatus,
  type Match,
  type ScoringConfig,
  type Team,
  type TeamPair,
  type Zone,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ResultadosPage() {
  let matches: Match[] = [];
  let pairs: TeamPair[] = [];
  let teams: Team[] = [];
  let zones: Zone[] = [];
  let scoring: Pick<
    ScoringConfig,
    "points_win" | "points_loss" | "points_per_game"
  > = {
    points_win: 2,
    points_loss: 1,
    points_per_game: 0.5,
  };

  try {
    [matches, pairs, teams, zones, scoring] = await Promise.all([
      getMatches(),
      getTeamPairs(),
      getTeams(),
      getZones(),
      getScoringConfig(),
    ]);
  } catch {
    matches = [];
    pairs = [];
    teams = [];
    zones = [];
  }

  const finishedCount = matches.filter(
    (m) => getMatchStatus(m) === "finalizado"
  ).length;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        eyebrow="Resultados"
        title="Partidos finalizados"
        description={`${finishedCount} partido${finishedCount === 1 ? "" : "s"} con resultado. Filtrá por zona, equipo, categoría o rama para ver estadísticas.`}
      />

      <ResultadosView
        matches={matches}
        pairs={pairs}
        teams={teams}
        zones={zones}
        scoring={scoring}
      />
    </div>
  );
}
