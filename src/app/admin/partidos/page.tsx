import { MatchManager } from "@/components/admin/MatchManager";
import { getMatches, getTeamPairs, getTeams, getZones } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminPartidosPage() {
  const [matches, teams, zones, pairs] = await Promise.all([
    getMatches(),
    getTeams(),
    getZones(),
    getTeamPairs(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">Partidos</h1>
        <p className="mt-2 text-[var(--muted)]">
          Separá partidos de <strong>zona</strong> (1vs4, 2vs3, gan vs gan…) de
          la <strong>llave eliminatoria</strong> (copas de oro y plata). Usá
          los bloques libres para ver huecos de horario.
        </p>
      </header>
      <MatchManager
        matches={matches}
        teams={teams}
        zones={zones}
        pairs={pairs}
      />
    </div>
  );
}
