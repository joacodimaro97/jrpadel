"use client";

import { useTransition } from "react";
import { updateTournamentAction } from "@/lib/actions/tournament";
import { notifyAction } from "@/lib/toast";
import {
  BRACKET_STAGE_LABELS,
  BRACKET_STAGES,
  type TournamentConfig,
} from "@/lib/types";

export function TournamentForm({ config }: { config: TournamentConfig }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="panel grid max-w-xl gap-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const res = await updateTournamentAction(fd);
          notifyAction(res, "Configuración del torneo guardada");
        });
      }}
    >
      <div>
        <h2 className="font-display text-2xl text-[var(--ink)]">Torneo / llave</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Definí desde qué etapa arranca la eliminatoria. Si una llave queda
          vacía, el rival se puede marcar como BYE y pasa directo.
        </p>
      </div>

      <div>
        <label className="label">Nombre</label>
        <input
          name="name"
          className="input"
          defaultValue={config.name}
          required
        />
      </div>

      <div>
        <label className="label">La llave arranca en</label>
        <select
          name="bracket_start"
          className="input"
          defaultValue={config.bracket_start}
        >
          {BRACKET_STAGES.map((s) => (
            <option key={s} value={s}>
              {BRACKET_STAGE_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Guardando…" : "Guardar torneo"}
      </button>
    </form>
  );
}
