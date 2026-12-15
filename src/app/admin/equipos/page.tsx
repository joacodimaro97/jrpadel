import { PairForms } from "@/components/admin/PairForms";
import { TeamForms } from "@/components/admin/TeamForms";
import { ZoneConfigForms } from "@/components/admin/ZoneConfigForms";
import { getTeamPairs, getTeams, getZones } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminEquiposPage() {
  const [teams, zones, pairs] = await Promise.all([
    getTeams(),
    getZones(),
    getTeamPairs(),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">Equipos</h1>
        <p className="mt-2 text-[var(--muted)]">
          Zonas, numeración, parejas (2 jugadores por categoría/rama) y cruces.
        </p>
      </header>
      <ZoneConfigForms zones={zones} />
      <TeamForms teams={teams} zones={zones} />
      <PairForms teams={teams} pairs={pairs} />
    </div>
  );
}
