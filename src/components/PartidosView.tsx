"use client";

import { useMemo, useState } from "react";
import {
  BranchIcon,
  IconCalendar,
  IconCategory,
  IconCheck,
  IconFilter,
  IconLive,
  IconTeam,
  IconZone,
} from "@/components/Icons";
import { MatchCard } from "@/components/MatchCard";
import { MatchProgressStrip } from "@/components/MatchProgressStrip";
import { ScheduleBlocksPublic } from "@/components/ScheduleBlocksPublic";
import { computeMatchProgress } from "@/lib/match-progress";
import { argentinaNow, formatDate } from "@/lib/time";
import {
  BRANCHES,
  CATEGORIES,
  getMatchStatus,
  type Match,
  type Team,
  type TeamPair,
  type Zone,
} from "@/lib/types";

function sortBySchedule(a: Match, b: Match) {
  const byDate = a.match_date.localeCompare(b.match_date);
  if (byDate !== 0) return byDate;
  return a.start_time.localeCompare(b.start_time);
}

function groupByDate(list: Match[], newestFirst = false) {
  const map = new Map<string, Match[]>();
  for (const m of list) {
    const bucket = map.get(m.match_date) ?? [];
    bucket.push(m);
    map.set(m.match_date, bucket);
  }
  return [...map.entries()].sort(([a], [b]) =>
    newestFirst ? b.localeCompare(a) : a.localeCompare(b)
  );
}

export function PartidosView({
  matches,
  pairs,
  teams,
  zones,
}: {
  matches: Match[];
  pairs: TeamPair[];
  teams: Team[];
  zones: Zone[];
}) {
  const [date, setDate] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [category, setCategory] = useState("");
  const [branch, setBranch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [finishedOpen, setFinishedOpen] = useState(false);

  const today = argentinaNow().date;

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      if (date && m.match_date !== date) return false;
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
  }, [matches, date, zoneId, teamId, category, branch]);

  const { live, todayUpcoming, laterUpcoming, finished } = useMemo(() => {
    const liveList: Match[] = [];
    const todayList: Match[] = [];
    const laterList: Match[] = [];
    const finishedList: Match[] = [];

    for (const m of filtered) {
      const status = getMatchStatus(m);
      if (status === "en_juego") {
        liveList.push(m);
        continue;
      }
      if (status === "finalizado" || status === "bye") {
        finishedList.push(m);
        continue;
      }
      if (m.match_date === today) {
        todayList.push(m);
      } else if (m.match_date > today) {
        laterList.push(m);
      }
    }

    liveList.sort(sortBySchedule);
    todayList.sort(sortBySchedule);
    laterList.sort(sortBySchedule);
    finishedList.sort((a, b) => {
      const byDate = b.match_date.localeCompare(a.match_date);
      if (byDate !== 0) return byDate;
      return b.start_time.localeCompare(a.start_time);
    });

    return {
      live: liveList,
      todayUpcoming: todayList,
      laterUpcoming: laterList,
      finished: finishedList,
    };
  }, [filtered, today]);

  const laterByDate = groupByDate(laterUpcoming);
  const finishedByDate = groupByDate(finished, true);
  const availableDates = useMemo(
    () => [...new Set(matches.map((m) => m.match_date))].sort(),
    [matches]
  );

  const activeFilterCount = [date, zoneId, teamId, category, branch].filter(
    Boolean
  ).length;
  const hasFilters = activeFilterCount > 0;
  const clearFilters = () => {
    setDate("");
    setZoneId("");
    setTeamId("");
    setCategory("");
    setBranch("");
  };

  const todayCount = live.length + todayUpcoming.length;
  const empty =
    todayCount === 0 &&
    laterUpcoming.length === 0 &&
    finished.length === 0;

  const progress = useMemo(
    () => computeMatchProgress({ zones, teams, pairs, matches }),
    [zones, teams, pairs, matches]
  );

  const featuredToday =
    live.length === 0 && todayUpcoming.length > 0 ? todayUpcoming[0] : null;

  return (
    <div className="space-y-6">
      <MatchProgressStrip progress={progress} />

      {/* Prioridad: partidos de hoy */}
      {(live.length > 0 || todayUpcoming.length > 0) && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--court)]">
            {live.length > 0 ? (
              <IconLive className="h-5 w-5 text-[var(--ok)]" />
            ) : (
              <IconCalendar className="h-5 w-5 text-[var(--jr-blue)]" />
            )}
            Hoy
            <span className="text-base font-sans font-medium text-[var(--muted)]">
              ({todayCount})
            </span>
          </h2>

          {live.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {live.map((m) => (
                <MatchCard key={m.id} match={m} pairs={pairs} />
              ))}
            </div>
          )}

          {featuredToday && (
            <MatchCard match={featuredToday} pairs={pairs} featured />
          )}

          {todayUpcoming.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {todayUpcoming
                .filter((m) => m.id !== featuredToday?.id)
                .map((m) => (
                  <MatchCard key={m.id} match={m} pairs={pairs} />
                ))}
            </div>
          )}
        </section>
      )}

      {/* Horarios libres / ocupados */}
      <ScheduleBlocksPublic matches={matches} />

      {/* Filtros */}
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
          <div className="panel grid gap-3 p-4 sm:grid-cols-2 md:p-5 lg:grid-cols-5">
            <label className="block">
              <span className="label inline-flex items-center gap-1.5">
                <IconCalendar className="h-3.5 w-3.5" />
                Fecha
              </span>
              <select
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              >
                <option value="">Todas</option>
                {availableDates.map((d) => (
                  <option key={d} value={d}>
                    {formatDate(d)}
                  </option>
                ))}
              </select>
            </label>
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
                <BranchIcon
                  branch={branch || "Caballeros"}
                  className="h-3.5 w-3.5"
                />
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

      {empty && (
        <p className="panel p-6 text-sm text-[var(--muted)]">
          {hasFilters
            ? "No hay partidos con esos filtros."
            : "Todavía no hay partidos programados."}
        </p>
      )}

      {/* Próximos días */}
      {laterUpcoming.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-2xl text-[var(--court)]">
            <IconCalendar className="h-5 w-5 text-[var(--jr-blue)]" />
            Próximos días
            <span className="text-base font-sans font-medium text-[var(--muted)]">
              ({laterUpcoming.length})
            </span>
          </h2>
          {laterByDate.map(([d, list]) => (
            <div key={d} className="space-y-3">
              <h3 className="text-sm font-semibold tracking-wide first-letter:uppercase text-[var(--muted)]">
                {formatDate(d)}
              </h3>
              <div className="grid gap-3 lg:grid-cols-2">
                {list.map((m) => (
                  <MatchCard key={m.id} match={m} pairs={pairs} />
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Finalizados */}
      {finished.length > 0 && (
        <section className="space-y-3">
          <button
            type="button"
            className="group flex w-full items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:shadow-md active:translate-y-0"
            onClick={() => setFinishedOpen((open) => !open)}
            aria-expanded={finishedOpen}
          >
            <span className="inline-flex items-center gap-2 font-display text-2xl text-[var(--court)]">
              <IconCheck className="h-5 w-5 text-[var(--muted)]" />
              Finalizados{" "}
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({finished.length})
              </span>
            </span>
            <span className="text-sm font-medium text-[var(--jr-blue)] transition group-hover:underline underline-offset-2">
              {finishedOpen ? "Ocultar" : "Ver"}
            </span>
          </button>

          {finishedOpen && (
            <div className="space-y-4">
              {finishedByDate.map(([d, list]) => (
                <div key={d} className="space-y-3">
                  <h3 className="text-sm font-semibold tracking-wide first-letter:uppercase text-[var(--muted)]">
                    {formatDate(d)}
                  </h3>
                  <div className="grid gap-3 lg:grid-cols-2">
                    {list.map((m) => (
                      <MatchCard key={m.id} match={m} pairs={pairs} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
