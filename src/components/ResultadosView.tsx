"use client";

import { useMemo, useState } from "react";
import {
  BranchIcon,
  IconCategory,
  IconFilter,
  IconGames,
  IconPoints,
  IconResults,
  IconTeam,
  IconTrophy,
  IconZone,
} from "@/components/Icons";
import { MatchCard } from "@/components/MatchCard";
import { formatDate, formatShortDate, formatTime } from "@/lib/time";
import {
  BRANCHES,
  CATEGORIES,
  getMatchStatus,
  type Match,
  type ScoringConfig,
  type Team,
  type TeamPair,
  type Zone,
} from "@/lib/types";

type TeamStat = {
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  lost: number;
  gamesFor: number;
  gamesAgainst: number;
  pointsFromMatches: number;
  pointsFromGames: number;
  totalPoints: number;
};

function buildTeamStats(
  matches: Match[],
  scoring: Pick<ScoringConfig, "points_win" | "points_loss" | "points_per_game">
): TeamStat[] {
  const map = new Map<string, TeamStat>();
  const winPts = Number(scoring.points_win);
  const lossPts = Number(scoring.points_loss);
  const gamePts = Number(scoring.points_per_game);

  const ensure = (id: string, name: string) => {
    let row = map.get(id);
    if (!row) {
      row = {
        teamId: id,
        teamName: name,
        played: 0,
        won: 0,
        lost: 0,
        gamesFor: 0,
        gamesAgainst: 0,
        pointsFromMatches: 0,
        pointsFromGames: 0,
        totalPoints: 0,
      };
      map.set(id, row);
    }
    return row;
  };

  for (const m of matches) {
    if (!m.team1_id || !m.team2_id) continue;
    if (m.games_team1 == null || m.games_team2 == null) continue;

    const t1 = ensure(m.team1_id, m.team1?.name ?? "Equipo");
    const t2 = ensure(m.team2_id, m.team2?.name ?? "Equipo");

    t1.played += 1;
    t2.played += 1;
    t1.gamesFor += m.games_team1;
    t1.gamesAgainst += m.games_team2;
    t2.gamesFor += m.games_team2;
    t2.gamesAgainst += m.games_team1;

    const winner = m.winner_id
      ? m.winner_id
      : m.games_team1 > m.games_team2
        ? m.team1_id
        : m.team2_id;

    if (winner === m.team1_id) {
      t1.won += 1;
      t2.lost += 1;
    } else {
      t2.won += 1;
      t1.lost += 1;
    }
  }

  for (const row of map.values()) {
    row.pointsFromMatches = row.won * winPts + row.lost * lossPts;
    row.pointsFromGames = row.gamesFor * gamePts;
    row.totalPoints = row.pointsFromMatches + row.pointsFromGames;
  }

  return [...map.values()].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.won !== a.won) return b.won - a.won;
    const diffA = a.gamesFor - a.gamesAgainst;
    const diffB = b.gamesFor - b.gamesAgainst;
    if (diffB !== diffA) return diffB - diffA;
    return a.teamName.localeCompare(b.teamName);
  });
}

export function ResultadosView({
  matches,
  pairs,
  teams,
  zones,
  scoring,
}: {
  matches: Match[];
  pairs: TeamPair[];
  teams: Team[];
  zones: Zone[];
  scoring: Pick<ScoringConfig, "points_win" | "points_loss" | "points_per_game">;
}) {
  const [zoneId, setZoneId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [category, setCategory] = useState("");
  const [branch, setBranch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const finished = useMemo(
    () => matches.filter((m) => getMatchStatus(m) === "finalizado"),
    [matches]
  );

  const filtered = useMemo(() => {
    return finished.filter((m) => {
      if (zoneId && m.zone_id !== zoneId) return false;
      if (
        teamId &&
        m.team1_id !== teamId &&
        m.team2_id !== teamId
      ) {
        return false;
      }
      if (category && m.category !== category) return false;
      if (branch && m.branch !== branch) return false;
      return true;
    });
  }, [finished, zoneId, teamId, category, branch]);

  const activeFilterCount = [zoneId, teamId, category, branch].filter(
    Boolean
  ).length;
  const hasFilters = activeFilterCount > 0;

  const stats = useMemo(
    () => (hasFilters ? buildTeamStats(filtered, scoring) : []),
    [hasFilters, filtered, scoring]
  );

  const sortedFiltered = useMemo(
    () =>
      [...filtered].sort((a, b) => {
        const byDate = b.match_date.localeCompare(a.match_date);
        if (byDate !== 0) return byDate;
        return b.start_time.localeCompare(a.start_time);
      }),
    [filtered]
  );

  const byDate = useMemo(() => {
    const map = new Map<string, Match[]>();
    for (const m of filtered) {
      const list = map.get(m.match_date) ?? [];
      list.push(m);
      map.set(m.match_date, list);
    }
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const clearFilters = () => {
    setZoneId("");
    setTeamId("");
    setCategory("");
    setBranch("");
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="group flex min-w-0 flex-1 items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:shadow-md active:translate-y-0"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
          >
            <span className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 font-display text-2xl text-[var(--court)]">
                <IconFilter className="h-5 w-5 text-[var(--jr-blue)]" />
                Filtros
              </span>
              {hasFilters && (
                <span className="badge bg-[var(--jr-blue-soft)] text-[var(--jr-blue)]">
                  {activeFilterCount} activo
                  {activeFilterCount === 1 ? "" : "s"}
                </span>
              )}
            </span>
            <span className="text-sm font-medium text-[var(--jr-blue)] transition group-hover:underline underline-offset-2">
              {filtersOpen ? "Ocultar" : "Ver"}
            </span>
          </button>
          {hasFilters && (
            <button
              type="button"
              className="btn-secondary shrink-0"
              onClick={clearFilters}
            >
              Limpiar
            </button>
          )}
        </div>

        {filtersOpen && (
          <div className="panel grid gap-3 p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-4">
            <label className="block">
              <span className="label inline-flex items-center gap-1.5">
                <IconZone className="h-3.5 w-3.5" />
                Zona
              </span>
              <select
                className="input"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
              >
                <option value="">Todas</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label inline-flex items-center gap-1.5">
                <IconTeam className="h-3.5 w-3.5" />
                Equipo
              </span>
              <select
                className="input"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
              >
                <option value="">Todos</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label inline-flex items-center gap-1.5">
                <IconCategory className="h-3.5 w-3.5" />
                Categoría
              </span>
              <select
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Todas</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label inline-flex items-center gap-1.5">
                <BranchIcon branch={branch || "Caballeros"} className="h-3.5 w-3.5" />
                Rama
              </span>
              <select
                className="input"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              >
                <option value="">Todas</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>

      {!finished.length ? (
        <p className="panel p-6 text-sm text-[var(--muted)]">
          Aún no hay resultados cargados.
        </p>
      ) : !filtered.length ? (
        <p className="panel p-6 text-sm text-[var(--muted)]">
          No hay resultados con esos filtros.
        </p>
      ) : hasFilters ? (
        <>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--court)]">
              <IconTrophy className="h-5 w-5 text-[var(--jr-blue)]" />
              Estadísticas{" "}
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({stats.length} equipo{stats.length === 1 ? "" : "s"})
              </span>
            </h2>
            <div className="panel overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Equipo</th>
                    <th className="px-4 py-3 text-center font-medium" title="Partidos jugados">
                      PJ
                    </th>
                    <th className="px-4 py-3 text-center font-medium" title="Partidos ganados">
                      PG
                    </th>
                    <th className="px-4 py-3 text-center font-medium" title="Partidos perdidos">
                      PP
                    </th>
                    <th className="px-4 py-3 text-center font-medium" title="Games a favor">
                      <span className="inline-flex items-center justify-center gap-1">
                        <IconGames className="h-3.5 w-3.5" />
                        GF
                      </span>
                    </th>
                    <th className="px-4 py-3 text-center font-medium" title="Games en contra">
                      GC
                    </th>
                    <th className="px-4 py-3 text-center font-medium">Dif</th>
                    <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">
                      Pts part.
                    </th>
                    <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">
                      Pts games
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="inline-flex items-center justify-end gap-1">
                        <IconPoints className="h-3.5 w-3.5" />
                        Pts
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((row, i) => (
                    <tr
                      key={row.teamId}
                      className="border-b border-[var(--line)] transition last:border-0 hover:bg-[var(--surface-2)]/60"
                    >
                      <td className="px-4 py-3 text-[var(--muted)]">{i + 1}</td>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                        {row.teamName}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums">
                        {row.played}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-[var(--ok)]">
                        {row.won}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums text-[var(--jr-red)]">
                        {row.lost}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums">
                        {row.gamesFor}
                      </td>
                      <td className="px-4 py-3 text-center tabular-nums">
                        {row.gamesAgainst}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold tabular-nums">
                        {row.gamesFor - row.gamesAgainst > 0 ? "+" : ""}
                        {row.gamesFor - row.gamesAgainst}
                      </td>
                      <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--muted)] sm:table-cell">
                        {row.pointsFromMatches}
                      </td>
                      <td className="hidden px-4 py-3 text-center tabular-nums text-[var(--muted)] sm:table-cell">
                        {row.pointsFromGames}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-display text-xl tabular-nums text-[var(--ink)]">
                          {row.totalPoints}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--court)]">
              <IconResults className="h-5 w-5 text-[var(--jr-blue)]" />
              Partidos filtrados{" "}
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({sortedFiltered.length})
              </span>
            </h2>
            <div className="panel overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium">Equipo 1</th>
                    <th className="px-4 py-3 font-medium">Equipo 2</th>
                    <th className="px-4 py-3 text-center font-medium">
                      <span className="inline-flex items-center justify-center gap-1">
                        <IconGames className="h-3.5 w-3.5" />
                        Games
                      </span>
                    </th>
                    <th className="px-4 py-3 font-medium">Ganador</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">
                      Cat.
                    </th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">
                      Rama
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedFiltered.map((m) => {
                    const winnerId =
                      m.winner_id ??
                      (m.games_team1 != null &&
                      m.games_team2 != null &&
                      m.games_team1 > m.games_team2
                        ? m.team1_id
                        : m.team2_id);
                    return (
                      <tr
                        key={m.id}
                        className="border-b border-[var(--line)] transition last:border-0 hover:bg-[var(--surface-2)]/60"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-[var(--muted)]">
                          {formatShortDate(m.match_date)}{" "}
                          {formatTime(m.start_time)}
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold ${
                            winnerId === m.team1_id
                              ? "text-[var(--ink)]"
                              : "text-[var(--muted)]"
                          }`}
                        >
                          {m.team1?.name ?? "—"}
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold ${
                            winnerId === m.team2_id
                              ? "text-[var(--ink)]"
                              : "text-[var(--muted)]"
                          }`}
                        >
                          {m.team2?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-center font-display text-lg tabular-nums">
                          {m.games_team1} – {m.games_team2}
                        </td>
                        <td className="px-4 py-3 font-medium text-[var(--ok)]">
                          {m.winner?.name ??
                            (winnerId === m.team1_id
                              ? m.team1?.name
                              : m.team2?.name) ??
                            "—"}
                        </td>
                        <td className="hidden px-4 py-3 text-[var(--muted)] sm:table-cell">
                          {m.category}
                        </td>
                        <td className="hidden px-4 py-3 text-[var(--muted)] sm:table-cell">
                          {m.branch}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        byDate.map(([date, list]) => (
          <section key={date} className="space-y-3">
            <h2 className="text-sm font-semibold tracking-wide text-[var(--muted)] first-letter:uppercase">
              {formatDate(date)}
            </h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {[...list]
                .sort((a, b) => b.start_time.localeCompare(a.start_time))
                .map((m) => (
                  <MatchCard key={m.id} match={m} pairs={pairs} />
                ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
