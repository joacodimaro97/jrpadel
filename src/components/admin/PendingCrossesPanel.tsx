"use client";

import { useMemo, useState } from "react";
import { BranchIcon, IconPending } from "@/components/Icons";
import { findPair, formatPairNames } from "@/lib/pairs";
import {
  findPendingCrossSlots,
  type PendingCrossSlot,
} from "@/lib/pending-crosses";
import { formatShortDate, formatTime } from "@/lib/time";
import type {
  Branch,
  Category,
  Match,
  Team,
  TeamPair,
  Zone,
} from "@/lib/types";

function teamName(teams: Team[], id: string | null): string {
  if (!id) return "Por definir";
  return teams.find((t) => t.id === id)?.name ?? "Equipo";
}

function pairLabel(
  pairs: TeamPair[],
  teams: Team[],
  teamId: string | null,
  category: Category,
  branch: Branch
): string {
  if (!teamId) return "Por definir";
  const pair = findPair(pairs, teamId, category, branch);
  return formatPairNames(pair) ?? teamName(teams, teamId);
}

function SideBlock({
  pair,
  team,
}: {
  pair: string;
  team: string;
}) {
  const undefinedPair = pair === "Por definir" || pair.includes("Sin definir");
  return (
    <div className="min-w-0 rounded-xl bg-[var(--surface)] px-3.5 py-3 ring-1 ring-[var(--line)]">
      <p
        className={`truncate text-sm font-semibold leading-snug ${
          undefinedPair ? "text-[var(--warn)]" : "text-[var(--ink)]"
        }`}
      >
        {pair}
      </p>
      <p className="mt-0.5 truncate text-xs text-[var(--muted)]">{team}</p>
    </div>
  );
}

function SourceMatchRow({
  label,
  match,
}: {
  label: string;
  match: Match;
}) {
  const t1 = match.team1?.name ?? "?";
  const t2 = match.team2?.name ?? "?";
  const hasScore = match.games_team1 != null && match.games_team2 != null;

  return (
    <div className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-2 px-3 py-2 text-xs">
      <span className="font-medium text-[var(--muted)]">{label}</span>
      <div className="min-w-0">
        <p className="truncate text-[var(--ink)]">
          {t1} <span className="text-[var(--muted)]">vs</span> {t2}
        </p>
        <p className="truncate text-[11px] text-[var(--muted)]">
          {formatShortDate(match.match_date)} · {formatTime(match.start_time)}
          {match.label ? ` · ${match.label}` : ""}
        </p>
      </div>
      {hasScore ? (
        <span className="font-display text-base tabular-nums text-[var(--ink)]">
          {match.games_team1}–{match.games_team2}
        </span>
      ) : (
        <span className="text-[var(--muted)]">—</span>
      )}
    </div>
  );
}

function PendingCrossCard({
  slot,
  teams,
  pairs,
}: {
  slot: PendingCrossSlot;
  teams: Team[];
  pairs: TeamPair[];
}) {
  const side1 = pairLabel(
    pairs,
    teams,
    slot.team1_id,
    slot.category,
    slot.branch
  );
  const side2 = pairLabel(
    pairs,
    teams,
    slot.team2_id,
    slot.category,
    slot.branch
  );

  const badge = slot.stale_match
    ? {
        text: "Reprogramar",
        className: "bg-orange-100 text-orange-800",
      }
    : slot.ready
      ? {
          text: "Listo para programar",
          className: "bg-amber-100 text-amber-900",
        }
      : {
          text: "Falta resultado",
          className: "bg-[var(--surface-2)] text-[var(--muted)]",
        };

  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface-2)]/35 shadow-sm">
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)] ring-1 ring-[var(--line)]">
                {slot.zone_name}
              </span>
              <span className="rounded-md bg-[var(--jr-blue-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jr-blue)]">
                {slot.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)] ring-1 ring-[var(--line)]">
                <BranchIcon branch={slot.branch} className="h-3 w-3" />
                {slot.branch}
              </span>
            </div>
            <h3 className="font-display text-xl leading-none text-[var(--ink)]">
              {slot.cross_label}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.className}`}
          >
            {badge.text}
          </span>
        </div>

        <div className="grid gap-2">
          <SideBlock pair={side1} team={teamName(teams, slot.team1_id)} />
          <div className="flex items-center gap-3 px-1">
            <span className="h-px flex-1 bg-[var(--line)]" aria-hidden />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              vs
            </span>
            <span className="h-px flex-1 bg-[var(--line)]" aria-hidden />
          </div>
          <SideBlock pair={side2} team={teamName(teams, slot.team2_id)} />
        </div>
      </div>

      <div className="border-t border-[var(--line)] bg-[var(--surface)]/80">
        <p className="px-3 pt-2.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          Origen · 1ª ronda
        </p>
        <div className="divide-y divide-[var(--line)]">
          <SourceMatchRow label="Fuente A" match={slot.source_a} />
          <SourceMatchRow label="Fuente B" match={slot.source_b} />
        </div>
      </div>
    </article>
  );
}

export function PendingCrossesPanel({
  matches,
  teams,
  zones,
  pairs,
}: {
  matches: Match[];
  teams: Team[];
  zones: Zone[];
  pairs: TeamPair[];
}) {
  const [open, setOpen] = useState(true);

  const pendingSlots = useMemo(
    () => findPendingCrossSlots({ matches, zones }),
    [matches, zones]
  );

  if (pendingSlots.length === 0) return null;

  return (
    <section className="space-y-3">
      <button
        type="button"
        className="group flex w-full items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md active:translate-y-0"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2 font-display text-2xl text-amber-900">
          <IconPending className="h-5 w-5 text-amber-700" />
          Por organizar
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-sm font-sans font-bold tabular-nums text-amber-800">
            {pendingSlots.length}
          </span>
        </span>
        <span className="text-sm font-medium text-amber-800 transition group-hover:underline underline-offset-2">
          {open ? "Ocultar" : "Ver"}
        </span>
      </button>

      {open && (
        <div className="space-y-3">
          <p className="text-sm text-[var(--muted)]">
            Cruces listos para cargar en el calendario. “Reprogramar” = hay un
            partido viejo sin resultado.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingSlots.map((slot) => (
              <PendingCrossCard
                key={slot.key}
                slot={slot}
                teams={teams}
                pairs={pairs}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
