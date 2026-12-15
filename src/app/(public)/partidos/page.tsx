import { PageHeader } from "@/components/PageHeader";
import { PartidosView } from "@/components/PartidosView";
import { getMatches, getTeamPairs, getTeams, getZones } from "@/lib/queries";
import type { Match, Team, TeamPair, Zone } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PartidosPage() {
  let matches: Match[] = [];
  let pairs: TeamPair[] = [];
  let teams: Team[] = [];
  let zones: Zone[] = [];

  try {
    [matches, pairs, teams, zones] = await Promise.all([
      getMatches(),
      getTeamPairs(),
      getTeams(),
      getZones(),
    ]);
  } catch {
    matches = [];
    pairs = [];
    teams = [];
    zones = [];
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        eyebrow="Calendario"
        title="Partidos"
        description="En juego, próximos y finalizados. Filtrá por fecha, zona, equipo, categoría o rama."
      />

      <PartidosView
        matches={matches}
        pairs={pairs}
        teams={teams}
        zones={zones}
      />
    </div>
  );
}
