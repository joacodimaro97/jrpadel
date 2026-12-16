import { ResultsManager } from "@/components/admin/ResultsManager";
import { getMatches, getZones } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminResultadosPage() {
  const [matches, zones] = await Promise.all([getMatches(), getZones()]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">
          Resultados
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Cargá games. El ganador y los puntos se calculan en el backend. Los
          cruces de segunda ronda se actualizan solos.
        </p>
      </header>
      <ResultsManager matches={matches} zones={zones} />
    </div>
  );
}
