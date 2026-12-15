import Link from "next/link";
import { getDashboardStats, getTeams } from "@/lib/queries";
import type { Match } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  let stats: {
    total: number;
    programados: number;
    pendientes: number;
    finalizados: number;
    upcoming: Match[];
  } = {
    total: 0,
    programados: 0,
    pendientes: 0,
    finalizados: 0,
    upcoming: [],
  };
  let teamsCount = 0;

  try {
    const [s, teams] = await Promise.all([getDashboardStats(), getTeams()]);
    stats = s;
    teamsCount = teams.length;
  } catch {
    // sin DB
  }

  const cards = [
    { href: "/admin/equipos", title: "Equipos", desc: `${teamsCount} equipos` },
    {
      href: "/admin/partidos",
      title: "Partidos",
      desc: `${stats.total} programados en total`,
    },
    {
      href: "/admin/resultados",
      title: "Resultados",
      desc: `${stats.finalizados} finalizados · ${stats.programados + stats.pendientes} sin resultado`,
    },
    {
      href: "/admin/configuracion",
      title: "Puntuación",
      desc: "Reglas editables del torneo",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-5xl text-[var(--court)]">
          Panel administrativo
        </h1>
        <p className="mt-2 text-[var(--muted)]">
          Gestioná equipos, programación, resultados y reglas de puntos.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="panel block p-6 transition hover:border-[var(--court)]">
            <h2 className="font-display text-3xl text-[var(--court)]">
              {c.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{c.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
