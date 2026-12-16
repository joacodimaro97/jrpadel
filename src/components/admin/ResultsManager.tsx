"use client";

import { useMemo, useState, useTransition } from "react";
import { saveResultAction } from "@/lib/actions/matches";
import { notifyAction } from "@/lib/toast";
import {
  BRANCHES,
  BRACKET_STAGE_LABELS,
  CATEGORIES,
  type Match,
  type Zone,
} from "@/lib/types";
import { formatShortDateTime } from "@/lib/time";

function hasResult(m: Match) {
  return m.games_team1 != null && m.games_team2 != null;
}

function matchMeta(m: Match) {
  if (m.phase === "llave") {
    return m.bracket_stage
      ? BRACKET_STAGE_LABELS[m.bracket_stage]
      : "Llave";
  }
  return m.zone?.name ?? "Zona";
}

export function ResultsManager({
  matches,
  zones,
}: {
  matches: Match[];
  zones: Zone[];
}) {
  const [pending, startTransition] = useTransition();
  const [loadedOpen, setLoadedOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [branch, setBranch] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [phase, setPhase] = useState("");

  const playable = useMemo(
    () => matches.filter((m) => m.team1_id && m.team2_id && !m.is_bye),
    [matches]
  );

  const filtered = useMemo(() => {
    return playable.filter((m) => {
      if (category && m.category !== category) return false;
      if (branch && m.branch !== branch) return false;
      if (zoneId && m.zone_id !== zoneId) return false;
      if (phase && m.phase !== phase) return false;
      return true;
    });
  }, [playable, category, branch, zoneId, phase]);

  const pendingMatches = useMemo(
    () => filtered.filter((m) => !hasResult(m)),
    [filtered]
  );
  const loadedMatches = useMemo(
    () => filtered.filter((m) => hasResult(m)),
    [filtered]
  );

  const activeFilterCount = [category, branch, zoneId, phase].filter(
    Boolean
  ).length;

  function clearFilters() {
    setCategory("");
    setBranch("");
    setZoneId("");
    setPhase("");
  }

  function saveResult(fd: FormData) {
    startTransition(async () => {
      const res = await saveResultAction(fd);
      notifyAction(res, "Resultado guardado");
    });
  }

  function clearResult(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("clear", "1");
    startTransition(async () => {
      const res = await saveResultAction(fd);
      notifyAction(res, "Resultado borrado");
    });
  }

  function renderForm(m: Match) {
    return (
      <form
        key={m.id}
        className="panel grid gap-3 p-4 md:grid-cols-[1.4fr_100px_100px_auto_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          saveResult(new FormData(e.currentTarget));
        }}
      >
        <input type="hidden" name="id" value={m.id} />
        <div>
          <p className="text-xs tracking-wide text-[var(--muted)]">
            {formatShortDateTime(m.match_date, m.start_time)} · {matchMeta(m)}
            {m.label ? ` · ${m.label}` : ""} · {m.category} · {m.branch}
          </p>
          <p className="mt-1 font-semibold">
            {m.team1?.name} vs {m.team2?.name}
          </p>
          {m.winner?.name && (
            <p className="mt-1 text-xs text-[var(--ok)]">
              Ganador: {m.winner.name}
              {hasResult(m)
                ? ` · ${m.games_team1}–${m.games_team2}`
                : ""}
            </p>
          )}
        </div>
        <div>
          <label className="label">Games E1</label>
          <input
            type="number"
            name="games_team1"
            min={0}
            required
            className="input"
            defaultValue={m.games_team1 ?? ""}
          />
        </div>
        <div>
          <label className="label">Games E2</label>
          <input
            type="number"
            name="games_team2"
            min={0}
            required
            className="input"
            defaultValue={m.games_team2 ?? ""}
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary" disabled={pending}>
            Guardar
          </button>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            className="btn-secondary"
            disabled={pending || !hasResult(m)}
            onClick={() => clearResult(m.id)}
          >
            Limpiar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="panel grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="label">Categoría</label>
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
        </div>
        <div>
          <label className="label">Rama</label>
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
        </div>
        <div>
          <label className="label">Zona</label>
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
        </div>
        <div>
          <label className="label">Fase</label>
          <select
            className="input"
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
          >
            <option value="">Todas</option>
            <option value="zona">Zona</option>
            <option value="llave">Llave</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            type="button"
            className="btn-secondary w-full"
            disabled={activeFilterCount === 0}
            onClick={clearFilters}
          >
            Limpiar filtros
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
        </div>
      </div>

      {!playable.length ? (
        <p className="panel p-5 text-sm text-[var(--muted)]">
          No hay partidos con ambos equipos para cargar resultados.
        </p>
      ) : !filtered.length ? (
        <p className="panel p-5 text-sm text-[var(--muted)]">
          No hay partidos con esos filtros.
        </p>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-2xl text-[var(--court)]">
              Pendientes{" "}
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({pendingMatches.length})
              </span>
            </h2>
            {pendingMatches.length === 0 ? (
              <p className="panel p-4 text-sm text-[var(--muted)]">
                No hay partidos pendientes de resultado
                {activeFilterCount > 0 ? " con estos filtros" : ""}.
              </p>
            ) : (
              pendingMatches.map(renderForm)
            )}
          </section>

          {loadedMatches.length > 0 && (
            <section className="space-y-3">
              <button
                type="button"
                className="group flex w-full items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:shadow-md active:translate-y-0"
                onClick={() => setLoadedOpen((open) => !open)}
                aria-expanded={loadedOpen}
              >
                <span className="font-display text-2xl text-[var(--court)]">
                  Resultados cargados{" "}
                  <span className="text-base font-sans font-medium text-[var(--muted)]">
                    ({loadedMatches.length})
                  </span>
                </span>
                <span className="text-sm font-medium text-[var(--jr-blue)] transition group-hover:underline underline-offset-2">
                  {loadedOpen ? "Ocultar" : "Ver"}
                </span>
              </button>
              {loadedOpen && loadedMatches.map(renderForm)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
