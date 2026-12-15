import { ScoringForm } from "@/components/admin/ScoringForm";
import { TournamentForm } from "@/components/admin/TournamentForm";
import { getScoringConfig, getTournamentConfig } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AdminConfigPage() {
  const [scoring, tournament] = await Promise.all([
    getScoringConfig(),
    getTournamentConfig(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">
          Configuración
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Puntos del torneo y desde qué etapa arranca la llave.
        </p>
      </header>
      <TournamentForm config={tournament} />
      <div>
        <h2 className="mb-4 font-display text-3xl text-[var(--court)]">
          Puntuación
        </h2>
        <ScoringForm config={scoring} />
      </div>
    </div>
  );
}
