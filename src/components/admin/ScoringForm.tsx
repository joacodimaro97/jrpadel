"use client";

import { useTransition } from "react";
import { updateScoringAction } from "@/lib/actions/scoring";
import { notifyAction } from "@/lib/toast";
import type { ScoringConfig } from "@/lib/types";

export function ScoringForm({ config }: { config: ScoringConfig }) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="panel grid max-w-xl gap-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(async () => {
          const res = await updateScoringAction(fd);
          notifyAction(
            res,
            "Reglas actualizadas. La tabla se recalcula sola."
          );
        });
      }}
    >
      <p className="text-sm text-[var(--muted)]">
        Valores híbridos: el admin define los puntos. Las posiciones usan siempre
        esta configuración (vista SQL / backend).
      </p>

      <div>
        <label className="label">Puntos por partido ganado</label>
        <input
          type="number"
          step="0.1"
          min={0}
          name="points_win"
          className="input"
          defaultValue={Number(config.points_win)}
          required
        />
      </div>
      <div>
        <label className="label">Puntos por partido perdido</label>
        <input
          type="number"
          step="0.1"
          min={0}
          name="points_loss"
          className="input"
          defaultValue={Number(config.points_loss)}
          required
        />
      </div>
      <div>
        <label className="label">Puntos por cada game ganado</label>
        <input
          type="number"
          step="0.1"
          min={0}
          name="points_per_game"
          className="input"
          defaultValue={Number(config.points_per_game)}
          required
        />
      </div>

      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Guardando…" : "Guardar reglas"}
      </button>
    </form>
  );
}
