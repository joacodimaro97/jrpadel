import { IconGames, IconPoints } from "@/components/Icons";
import type { Standing } from "@/lib/types";

const RANK_CLASSES = ["rank rank-1", "rank rank-2", "rank rank-3"];

export function rankClass(index: number) {
  return RANK_CLASSES[index] ?? "rank";
}

function Podium({ rows }: { rows: Standing[] }) {
  const top = rows.slice(0, 3);
  if (top.length < 3) return null;

  const order = [top[1], top[0], top[2]];
  const heights = ["md:mt-6", "", "md:mt-10"];

  return (
    <div className="grid gap-3 md:grid-cols-3 md:items-start">
      {order.map((row, i) => {
        const place = i === 1 ? 0 : i === 0 ? 1 : 2;
        return (
          <div
            key={row.team_id}
            className={`panel p-5 ${heights[i]} ${
              place === 0 ? "hero border-[var(--jr-blue)]/20 md:order-none" : ""
            } ${place === 0 ? "order-first" : ""}`}
          >
            <div className="flex items-center justify-between">
              <span className={rankClass(place)}>{place + 1}</span>
              <span className="text-xs text-[var(--muted)]">{row.zone_name}</span>
            </div>
            <p className="mt-3 truncate text-lg font-semibold text-[var(--ink)]">
              {row.team_name}
            </p>
            <p className="mt-1 font-display text-4xl tabular-nums text-[var(--ink)]">
              {Number(row.total_points)}
              <span className="ml-1 font-sans text-sm text-[var(--muted)]">pts</span>
            </p>
            <p className="mt-2 text-xs text-[var(--muted)]">
              {row.matches_won + row.matches_lost} jugados · {row.matches_won}{" "}
              ganados · {row.matches_lost} perdidos · {row.games_won} games
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function StandingsTable({ rows }: { rows: Standing[] }) {
  if (!rows.length) {
    return (
      <p className="panel p-6 text-sm text-[var(--muted)]">
        Todavía no hay puntos. Cargá resultados para ver la clasificación.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <Podium rows={rows} />

      <div className="panel overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Equipo</th>
              <th
                className="px-4 py-3 text-center font-medium"
                title="Partidos jugados"
              >
                PJ
              </th>
              <th
                className="px-4 py-3 text-center font-medium"
                title="Partidos ganados"
              >
                PG
              </th>
              <th
                className="px-4 py-3 text-center font-medium"
                title="Partidos perdidos"
              >
                PP
              </th>
              <th className="px-4 py-3 text-center font-medium">
                <span className="inline-flex items-center justify-center gap-1">
                  <IconGames className="h-3.5 w-3.5" />
                  Games
                </span>
              </th>
              <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">
                Pts part.
              </th>
              <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">
                Pts games
              </th>
              <th className="px-4 py-3 text-right font-medium">
                <span className="inline-flex items-center justify-end gap-1">
                  <IconPoints className="h-3.5 w-3.5" />
                  Total
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.team_id}
                className="border-b border-[var(--line)] transition last:border-0 hover:bg-[var(--surface-2)]/60"
              >
                <td className="px-4 py-3">
                  <span className={rankClass(i)}>{i + 1}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="font-semibold text-[var(--ink)]">{row.team_name}</p>
                  <p className="text-xs text-[var(--muted)]">{row.zone_name}</p>
                </td>
                <td className="px-4 py-3 text-center tabular-nums">
                  {row.matches_won + row.matches_lost}
                </td>
                <td className="px-4 py-3 text-center tabular-nums">{row.matches_won}</td>
                <td className="px-4 py-3 text-center tabular-nums">{row.matches_lost}</td>
                <td className="px-4 py-3 text-center tabular-nums">{row.games_won}</td>
                <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--muted)] sm:table-cell">
                  {Number(row.points_from_matches)}
                </td>
                <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--muted)] sm:table-cell">
                  {Number(row.points_from_games)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-display text-xl tabular-nums text-[var(--ink)]">
                    {Number(row.total_points)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
