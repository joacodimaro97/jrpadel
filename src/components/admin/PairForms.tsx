"use client";

import { useMemo, useState, useTransition } from "react";
import { deletePairAction, upsertPairAction } from "@/lib/actions/pairs";
import { notifyAction } from "@/lib/toast";
import {
  BRANCHES,
  CATEGORIES,
  type Team,
  type TeamPair,
} from "@/lib/types";

export function PairForms({
  teams,
  pairs,
}: {
  teams: Team[];
  pairs: TeamPair[];
}) {
  const [pending, startTransition] = useTransition();
  const [filterTeam, setFilterTeam] = useState("");

  const sortedTeams = useMemo(
    () =>
      [...teams].sort(
        (a, b) =>
          a.zone_id.localeCompare(b.zone_id) ||
          a.seed - b.seed ||
          a.name.localeCompare(b.name)
      ),
    [teams]
  );

  const visiblePairs = useMemo(() => {
    const list = filterTeam
      ? pairs.filter((p) => p.team_id === filterTeam)
      : pairs;
    return [...list].sort((a, b) => {
      const ta = a.team?.name ?? "";
      const tb = b.team?.name ?? "";
      return (
        ta.localeCompare(tb) ||
        a.category.localeCompare(b.category) ||
        a.branch.localeCompare(b.branch)
      );
    });
  }, [pairs, filterTeam]);

  function run(
    action: (fd: FormData) => Promise<{ error?: string; ok?: boolean }>,
    fd: FormData,
    okMsg: string
  ) {
    startTransition(async () => {
      notifyAction(await action(fd), okMsg);
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl text-[var(--court)]">Parejas</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Dos jugadores por equipo, categoría y rama (ej. FD team · 8VA ·
          Damas).
        </p>
      </div>

      <form
        className="panel grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          run(upsertPairAction, fd, "Pareja guardada");
          e.currentTarget.reset();
        }}
      >
        <div className="md:col-span-2 lg:col-span-3">
          <h3 className="font-display text-xl text-[var(--ink)]">
            Nueva pareja
          </h3>
        </div>
        <div>
          <label className="label">Equipo</label>
          <select name="team_id" required className="input">
            <option value="">Elegí equipo</option>
            {sortedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.seed} {t.name}
                {t.zone?.name ? ` · ${t.zone.name}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Categoría</label>
          <select name="category" required className="input" defaultValue="8VA">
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
            name="branch"
            required
            className="input"
            defaultValue="Caballeros"
          >
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Jugador 1</label>
          <input name="player1_name" required className="input" />
        </div>
        <div>
          <label className="label">Jugador 2</label>
          <input name="player2_name" required className="input" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary" disabled={pending}>
            Agregar pareja
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label">Filtrar por equipo</label>
          <select
            className="input w-auto min-w-[220px]"
            value={filterTeam}
            onChange={(e) => setFilterTeam(e.target.value)}
          >
            <option value="">Todos</option>
            {sortedTeams.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.seed} {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {visiblePairs.length === 0 && (
          <p className="panel p-5 text-sm text-[var(--muted)]">
            Todavía no hay parejas cargadas.
          </p>
        )}

        {visiblePairs.map((pair) => (
          <form
            key={pair.id}
            className="panel grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-[1.2fr_100px_120px_1fr_1fr_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                upsertPairAction,
                new FormData(e.currentTarget),
                "Pareja actualizada"
              );
            }}
          >
            <input type="hidden" name="id" value={pair.id} />
            <div>
              <label className="label">Equipo</label>
              <select
                name="team_id"
                className="input"
                defaultValue={pair.team_id}
                required
              >
                {sortedTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    #{t.seed} {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Cat.</label>
              <select
                name="category"
                className="input"
                defaultValue={pair.category}
                required
              >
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
                name="branch"
                className="input"
                defaultValue={pair.branch}
                required
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Jugador 1</label>
              <input
                name="player1_name"
                className="input"
                defaultValue={pair.player1_name}
                required
              />
            </div>
            <div>
              <label className="label">Jugador 2</label>
              <input
                name="player2_name"
                className="input"
                defaultValue={pair.player2_name}
                required
              />
            </div>
            <div className="flex items-end">
              <button type="submit" className="btn-secondary" disabled={pending}>
                Guardar
              </button>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                className="btn-danger"
                disabled={pending}
                onClick={() => {
                  if (!confirm("¿Eliminar esta pareja?")) return;
                  const fd = new FormData();
                  fd.set("id", pair.id);
                  run(deletePairAction, fd, "Pareja eliminada");
                }}
              >
                Eliminar
              </button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}
