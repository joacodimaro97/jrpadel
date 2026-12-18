"use client";

import { IconCup, IconZone } from "@/components/Icons";
import type { MatchProgress, PhaseProgress } from "@/lib/match-progress";

function CompactPhase({
  label,
  progress,
  cup,
}: {
  label: string;
  progress: PhaseProgress;
  cup?: "gold" | "silver";
}) {
  if (progress.total === 0) return null;

  return (
    <div className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2">
      <div className="flex items-center gap-2">
        {cup ? (
          <IconCup variant={cup} className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <IconZone className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
        )}
        <span className="truncate text-xs font-medium text-[var(--muted)]">
          {label}
        </span>
        <span className="ml-auto text-xs tabular-nums">
          <span className="font-semibold text-[var(--ok)]">{progress.played}</span>
          <span className="text-[var(--muted)]">/</span>
          <span className="font-semibold text-[var(--ink)]">{progress.total}</span>
        </span>
      </div>
      <p className="mt-1 truncate text-[11px] text-[var(--muted)]">
        {progress.scheduled > 0 && (
          <span className="text-[var(--jr-blue)]">
            {progress.scheduled} prog.
          </span>
        )}
        {progress.scheduled > 0 && progress.unscheduled > 0 && (
          <span> · </span>
        )}
        {progress.unscheduled > 0 && (
          <span className="text-[var(--warn)]">
            {progress.unscheduled} sin prog.
          </span>
        )}
        {progress.scheduled === 0 && progress.unscheduled === 0 && (
          <span className="text-[var(--ok)]">Completo</span>
        )}
      </p>
    </div>
  );
}

export function MatchProgressStrip({ progress }: { progress: MatchProgress }) {
  const hasProgress =
    progress.zone.total > 0 ||
    progress.gold.total > 0 ||
    progress.silver.total > 0;

  if (!hasProgress) return null;

  return (
    <section className="space-y-1.5">
      <div className="grid gap-2 sm:grid-cols-3">
        <CompactPhase label="Zona" progress={progress.zone} />
        <CompactPhase label="Oro" progress={progress.gold} cup="gold" />
        <CompactPhase label="Plata" progress={progress.silver} cup="silver" />
      </div>
      <p className="text-[11px] text-[var(--muted)]">
        Jugados / total. “Prog.” = en juego o con fecha de hoy en adelante.
        “Sin prog.” = falta crear o reprogramar (fecha pasada sin resultado no
        cuenta).
      </p>
    </section>
  );
}
