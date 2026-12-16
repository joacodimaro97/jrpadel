import Link from "next/link";
import {
  IconCalendar,
  IconCheck,
  IconLive,
  IconPending,
  IconScheduled,
  IconTrophy,
} from "@/components/Icons";
import { MatchCard } from "@/components/MatchCard";
import { rankClass } from "@/components/StandingsTable";
import {
  getDashboardStats,
  getScoringConfig,
  getStandings,
  getTeamPairs,
  getTeams,
} from "@/lib/queries";
import type { Match, ScoringConfig, Standing, Team, TeamPair } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let stats: Awaited<ReturnType<typeof getDashboardStats>>;
  let standings: Standing[];
  let teams: Team[];
  let scoring: ScoringConfig;
  let pairs: TeamPair[] = [];
  let dbError: string | null = null;

  try {
    [stats, standings, teams, scoring, pairs] = await Promise.all([
      getDashboardStats(),
      getStandings(),
      getTeams(),
      getScoringConfig(),
      getTeamPairs(),
    ]);
  } catch (e) {
    dbError =
      e instanceof Error
        ? e.message
        : "No se pudo conectar con Supabase. Revisá .env.local";
    stats = {
      total: 0,
      programados: 0,
      pendientes: 0,
      finalizados: 0,
      enJuego: 0,
      upcoming: [] as Match[],
      teamsCount: 0,
    };
    standings = [];
    teams = [];
    pairs = [];
    scoring = {
      id: 1,
      points_win: 2,
      points_loss: 1,
      points_per_game: 0.5,
      updated_at: "",
    };
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="hero panel relative overflow-hidden px-6 py-10 md:px-10 md:py-14">
        <p className="eyebrow">Pádel por equipos</p>
        <p className="mt-2 font-display text-5xl tracking-tight text-[var(--ink)] md:text-7xl">
          Torneo <span className="text-[var(--jr-blue)]">J</span>
          <span className="text-[var(--jr-red)]">R</span>
        </p>
        <p className="mt-3 max-w-xl text-base text-[var(--muted)] md:text-lg">
          Seguí los partidos en vivo, los próximos cruces y la tabla de
          posiciones.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/partidos" className="btn-primary">
            {stats.enJuego > 0 && <span className="live-dot" aria-hidden />}
            {stats.enJuego > 0 ? "Ver partidos en juego" : "Ver partidos"}
          </Link>
          <Link href="/posiciones" className="btn-secondary">
            Posiciones
          </Link>
        </div>
      </header>

      {dbError && (
        <div className="rounded-2xl border border-[var(--jr-red)]/20 bg-[var(--jr-red-soft)] p-4 text-sm text-[var(--jr-red)]">
          <p className="font-semibold">Base de datos no conectada</p>
          <p className="mt-1">{dbError}</p>
          <p className="mt-2 text-[var(--ink)]">
            Copiá <code className="rounded bg-white px-1">.env.example</code> a{" "}
            <code className="rounded bg-white px-1">.env.local</code>, cargá la
            migración SQL en Supabase y reiniciá el servidor.
          </p>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "En juego", value: stats.enJuego, accent: "bg-[var(--ok)]", live: true, Icon: IconLive },
          { label: "Programados", value: stats.programados, accent: "bg-[var(--jr-blue)]", live: false, Icon: IconScheduled },
          { label: "Pendientes", value: stats.pendientes, accent: "bg-[var(--warn)]", live: false, Icon: IconPending },
          { label: "Finalizados", value: stats.finalizados, accent: "bg-[var(--ink)]", live: false, Icon: IconCheck },
        ].map((item) => {
          const highlight = item.live && item.value > 0;
          return (
            <div
              key={item.label}
              className={`panel relative overflow-hidden p-5 ${
                highlight ? "border-[var(--ok)]/40 bg-[var(--ok-soft)]" : ""
              }`}
            >
              <span
                className={`absolute inset-x-0 top-0 h-1 ${item.accent} ${
                  highlight || !item.live ? "opacity-80" : "opacity-20"
                }`}
                aria-hidden
              />
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                {highlight ? (
                  <span className="live-dot" aria-hidden />
                ) : (
                  <item.Icon className="h-3.5 w-3.5" />
                )}
                {item.label}
              </p>
              <p
                className={`mt-2 font-display text-4xl tabular-nums ${
                  highlight ? "text-[var(--ok)]" : "text-[var(--ink)]"
                }`}
              >
                {item.value}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 flex min-h-10 items-end justify-between">
            <h2 className="inline-flex items-center gap-2 font-display text-3xl leading-none text-[var(--court)]">
              <IconCalendar className="h-6 w-6 text-[var(--jr-blue)]" />
              Próximos partidos
            </h2>
            <Link href="/partidos" className="link text-sm">
              Ver todos
            </Link>
          </div>
          <div className="space-y-3">
            {stats.upcoming.length === 0 ? (
              <p className="panel p-5 text-sm text-[var(--muted)]">
                No hay partidos próximos cargados.
              </p>
            ) : (
              stats.upcoming.map((m, i) => (
                <MatchCard
                  key={m.id}
                  match={m}
                  pairs={pairs}
                  featured={i === 0}
                />
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-3 flex min-h-10 items-end justify-between">
              <h2 className="font-display text-3xl leading-none text-[var(--court)]">
                Resumen
              </h2>
            </div>
            <div className="panel grid grid-cols-2 gap-px overflow-hidden bg-[var(--line)]">
              {[
                { label: "Equipos", value: teams.length },
                { label: "Pts por victoria", value: Number(scoring.points_win) },
                { label: "Pts por derrota", value: Number(scoring.points_loss) },
                { label: "Pts por game", value: Number(scoring.points_per_game) },
              ].map((item) => (
                <div key={item.label} className="bg-[var(--surface)] p-4">
                  <p className="text-xs text-[var(--muted)]">{item.label}</p>
                  <p className="mt-1 font-display text-2xl tabular-nums text-[var(--ink)]">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 flex min-h-10 items-end justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-3xl leading-none text-[var(--court)]">
                <IconTrophy className="h-6 w-6 text-[var(--jr-blue)]" />
                Top 3
              </h2>
              <Link href="/posiciones" className="link text-sm">
                Tabla completa
              </Link>
            </div>
            <div className="panel p-2">
              <ol>
                {standings.slice(0, 3).map((row, i) => (
                  <li
                    key={row.team_id}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-[var(--surface-2)]"
                  >
                    <span className={rankClass(i)}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {row.team_name}
                      </span>
                      <span className="block text-xs text-[var(--muted)]">
                        {row.zone_name} · {row.matches_won + row.matches_lost}PJ ·{" "}
                        {row.matches_won}G {row.matches_lost}P
                      </span>
                    </span>
                    <span className="font-display text-2xl tabular-nums text-[var(--ink)]">
                      {Number(row.total_points)}
                      <span className="ml-1 font-sans text-xs text-[var(--muted)]">
                        pts
                      </span>
                    </span>
                  </li>
                ))}
                {!standings.length && (
                  <li className="p-3 text-sm text-[var(--muted)]">Sin datos aún.</li>
                )}
              </ol>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
