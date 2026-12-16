import { MatchManager } from "@/components/admin/MatchManager";
import {
  getMatches,
  getTeamPairs,
  getTeams,
  getTournamentConfig,
  getZones,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminPartidosPage() {
  const [matches, teams, zones, tournament, pairs] = await Promise.all([
    getMatches(),
    getTeams(),
    getZones(),
    getTournamentConfig(),
    getTeamPairs(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">Partidos</h1>
        <p className="mt-2 text-[var(--muted)]">
          Separá partidos de <strong>zona</strong> (1vs4, 2vs3, gan vs gan…) de
          la <strong>llave</strong> (octavos, cuartos, semi, final). Usá los
          bloques libres para ver huecos de horario.
        </p>
      </header>
      <MatchManager
        matches={matches}
        teams={teams}
        zones={zones}
        tournament={tournament}
        pairs={pairs}
      />
    </div>
  );
}
