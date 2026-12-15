import { PageHeader } from "@/components/PageHeader";
import { StandingsTable } from "@/components/StandingsTable";
import { getScoringConfig, getStandings } from "@/lib/queries";
import type { ScoringConfig, Standing } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PosicionesPage() {
  let standings: Standing[] = [];
  let scoring: Pick<
    ScoringConfig,
    "points_win" | "points_loss" | "points_per_game"
  > = {
    points_win: 2,
    points_loss: 1,
    points_per_game: 0.5,
  };

  try {
    const [s, c] = await Promise.all([getStandings(), getScoringConfig()]);
    standings = s;
    scoring = c;
  } catch {
    // sin DB
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Clasificación"
        title="Tabla de posiciones"
        description={
          <>
            Suma de todas las categorías. Victoria{" "}
            <strong className="text-[var(--ink)]">{Number(scoring.points_win)}</strong>{" "}
            · Derrota{" "}
            <strong className="text-[var(--ink)]">{Number(scoring.points_loss)}</strong>{" "}
            · Game{" "}
            <strong className="text-[var(--ink)]">
              {Number(scoring.points_per_game)}
            </strong>
          </>
        }
      />
      <StandingsTable rows={standings} />
    </div>
  );
}
