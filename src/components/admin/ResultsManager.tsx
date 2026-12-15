"use client";

import { useTransition } from "react";
import { saveResultAction } from "@/lib/actions/matches";
import { notifyAction } from "@/lib/toast";
import type { Match } from "@/lib/types";
import { formatMatchOption } from "@/lib/time";

export function ResultsManager({ matches }: { matches: Match[] }) {
  const [pending, startTransition] = useTransition();

  const playable = matches.filter((m) => m.team1_id && m.team2_id);

  return (
    <div className="space-y-4">
      {!playable.length && (
        <p className="panel p-5 text-sm text-[var(--muted)]">
          No hay partidos con ambos equipos para cargar resultados.
        </p>
      )}

      {playable.map((m) => (
        <form
          key={m.id}
          className="panel grid gap-3 p-4 md:grid-cols-[1.4fr_100px_100px_auto_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startTransition(async () => {
              const res = await saveResultAction(fd);
              notifyAction(res, "Resultado guardado");
            });
          }}
        >
          <input type="hidden" name="id" value={m.id} />
          <div>
            <p className="text-xs tracking-wide text-[var(--muted)]">
              {formatMatchOption(m)}
            </p>
            <p className="mt-1 font-semibold">
              {m.team1?.name} vs {m.team2?.name}
            </p>
            {m.winner?.name && (
              <p className="mt-1 text-xs text-[var(--ok)]">
                Ganador actual: {m.winner.name}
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
              disabled={pending || m.games_team1 == null}
              onClick={() => {
                const fd = new FormData();
                fd.set("id", m.id);
                fd.set("clear", "1");
                startTransition(async () => {
                  const res = await saveResultAction(fd);
                  notifyAction(res, "Resultado borrado");
                });
              }}
            >
              Limpiar
            </button>
          </div>
        </form>
      ))}
    </div>
  );
}
