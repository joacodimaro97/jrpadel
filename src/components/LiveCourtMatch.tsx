"use client";

import { useEffect, useState } from "react";
import {
  BranchIcon,
  IconBoxingGlove,
  IconCategory,
  IconClock,
  IconTag,
  IconZone,
} from "@/components/Icons";
import { findPair } from "@/lib/pairs";
import {
  BRACKET_STAGE_LABELS,
  getMatchStatus,
  type Match,
  type TeamPair,
} from "@/lib/types";
import {
  formatCountdown,
  formatShortDate,
  formatTime,
  msUntilMatch,
} from "@/lib/time";

/**
 * FIP / Premier Padel: 20 m × 10 m (proporción 2:1).
 * Línea de saque corrida hacia el fondo para lectura clara en UI.
 */
const SERVICE_PCT = 22;
const PAD = 3;

function playerNames(pair: TeamPair | null): [string, string] {
  if (!pair) return ["Jugador 1", "Jugador 2"];
  return [
    pair.player1_name?.trim() || "Jugador 1",
    pair.player2_name?.trim() || "Jugador 2",
  ];
}

function PlayerChip({ name }: { name: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5">
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/85 bg-[var(--ink)]/65 text-[10px] font-bold uppercase tracking-wide text-white shadow-md sm:h-10 sm:w-10 sm:text-[11px]"
        aria-hidden
      >
        {name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0])
          .join("")}
      </span>
      <span className="max-w-[5.5rem] truncate text-center text-[11px] font-semibold leading-tight text-white drop-shadow sm:max-w-[6.5rem] sm:text-xs">
        {name}
      </span>
    </div>
  );
}

function PlayersOnCourt({
  side,
  players,
}: {
  side: "left" | "right";
  players: [string, string] | null;
}) {
  const style =
    side === "left"
      ? {
          left: `${SERVICE_PCT + PAD}%`,
          right: `${50 + PAD}%`,
        }
      : {
          left: `${50 + PAD}%`,
          right: `${SERVICE_PCT + PAD}%`,
        };

  return (
    <div
      className="absolute top-[6%] bottom-[6%] z-10 flex flex-col items-center"
      style={style}
    >
      {players ? (
        <div className="flex min-h-0 w-full flex-1 flex-col">
          <div className="flex flex-1 items-center justify-center pb-1">
            <PlayerChip name={players[0]} />
          </div>
          <div className="h-[12%]" aria-hidden />
          <div className="flex flex-1 items-center justify-center pt-1">
            <PlayerChip name={players[1]} />
          </div>
        </div>
      ) : (
        <p className="flex flex-1 items-center text-xs font-semibold text-white/80">
          Pasa directo
        </p>
      )}
    </div>
  );
}

function TeamEndLabel({
  name,
  score,
  align,
}: {
  name: string;
  score: number | null;
  align: "left" | "right";
}) {
  return (
    <div
      className={`min-w-0 flex-1 ${
        align === "left" ? "text-left" : "text-right"
      }`}
    >
      <p className="truncate text-sm font-semibold text-[var(--ink)]">{name}</p>
      {score != null && (
        <p className="text-xs tabular-nums text-[var(--muted)]">{score} games</p>
      )}
    </div>
  );
}

function useCountdown(matchDate: string, startTime: string) {
  const [ms, setMs] = useState(() => msUntilMatch(matchDate, startTime));

  useEffect(() => {
    setMs(msUntilMatch(matchDate, startTime));
    const id = window.setInterval(() => {
      setMs(msUntilMatch(matchDate, startTime));
    }, 1000);
    return () => window.clearInterval(id);
  }, [matchDate, startTime]);

  return ms;
}

export function LiveCourtMatch({
  match,
  pairs = [],
  mode,
}: {
  match: Match;
  pairs?: TeamPair[];
  /** live = en juego; countdown = próximo con reloj */
  mode?: "live" | "countdown";
}) {
  const status = getMatchStatus(match);
  const resolvedMode =
    mode ?? (status === "en_juego" ? "live" : "countdown");
  const isLive = resolvedMode === "live";
  const remaining = useCountdown(match.match_date, match.start_time);

  const pair1 = findPair(pairs, match.team1_id, match.category, match.branch);
  const pair2 = match.is_bye
    ? null
    : findPair(pairs, match.team2_id, match.category, match.branch);
  const players1 = playerNames(pair1);
  const players2 = match.is_bye ? null : playerNames(pair2);

  const team1Name = match.team1?.name ?? "Por definir";
  const team2Name = match.is_bye
    ? "BYE"
    : match.team2?.name ?? "Por definir";

  const stage =
    match.phase === "llave"
      ? match.bracket_stage
        ? BRACKET_STAGE_LABELS[match.bracket_stage]
        : "Llave"
      : match.zone?.name ?? null;

  return (
    <article
      className={`panel overflow-hidden transition duration-150 hover:-translate-y-0.5 hover:shadow-md ${
        isLive
          ? "border-[var(--ok)]/40 ring-1 ring-[var(--ok)]/20 hover:border-[var(--ok)]/60"
          : "border-[var(--jr-blue)]/35 ring-1 ring-[var(--jr-blue)]/15 hover:border-[var(--jr-blue)]/55"
      }`}
    >
      <header
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${
          isLive
            ? "border-[var(--ok)]/20 bg-[var(--ok-soft)]"
            : "border-[var(--jr-blue)]/20 bg-[var(--jr-blue-soft)]"
        }`}
      >
        {isLive ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ok)]">
              <span className="live-dot" aria-hidden />
              En juego
            </span>
            <span className="inline-flex items-center gap-1 font-display text-base tabular-nums text-[var(--ink)]">
              <IconClock className="h-3.5 w-3.5 text-[var(--muted)]" />
              {formatTime(match.start_time)}
            </span>
            <span aria-hidden>·</span>
            <span>{formatShortDate(match.match_date)}</span>
          </p>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted)]">
              <span className="font-semibold text-[var(--jr-blue)]">
                Próximo partido
              </span>
              <span className="inline-flex items-center gap-1 font-display text-base tabular-nums text-[var(--ink)]">
                <IconClock className="h-3.5 w-3.5 text-[var(--muted)]" />
                {formatTime(match.start_time)}
              </span>
              <span aria-hidden>·</span>
              <span>{formatShortDate(match.match_date)}</span>
            </p>
            <p
              className="font-display text-2xl tabular-nums tracking-tight text-[var(--jr-blue)]"
              aria-live="polite"
            >
              {remaining > 0 ? formatCountdown(remaining) : "Ya es la hora"}
            </p>
          </div>
        )}
      </header>

      <div className="mx-auto my-3 w-full px-3 sm:px-4">
        <div className="mb-2 flex items-start justify-between gap-3">
          <TeamEndLabel
            name={team1Name}
            score={match.games_team1}
            align="left"
          />
          <span
            className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-xs font-semibold uppercase tracking-wide text-[var(--jr-red)]"
            aria-label="versus"
          >
            <IconBoxingGlove className="h-4 w-4 text-[var(--jr-red)]" />
            vs
            <IconBoxingGlove className="h-4 w-4 scale-x-[-1] text-[var(--jr-blue)]" />
          </span>
          <TeamEndLabel
            name={team2Name}
            score={match.is_bye ? null : match.games_team2}
            align="right"
          />
        </div>

        <div
          className="relative w-full overflow-hidden rounded-2xl border border-white/20 shadow-inner"
          style={{
            aspectRatio: "20 / 10",
            background:
              "linear-gradient(90deg, #1e4d8c 0%, #2563eb 46%, #1d4ed8 54%, #1e3a8a 100%)",
          }}
        >
          <div
            className="pointer-events-none absolute inset-[5%] rounded-md border-2 border-white/40"
            aria-hidden
          >
            <div
              className="absolute inset-y-0 border-l-2 border-white/55"
              style={{ left: `${SERVICE_PCT}%` }}
            />
            <div
              className="absolute inset-y-0 border-l-2 border-white/55"
              style={{ left: `${100 - SERVICE_PCT}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 border-t-2 border-white/50"
              style={{
                left: `${SERVICE_PCT}%`,
                width: `${50 - SERVICE_PCT}%`,
              }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 border-t-2 border-white/50"
              style={{
                left: "50%",
                width: `${50 - SERVICE_PCT}%`,
              }}
            />
            <div className="absolute inset-y-0 left-1/2 w-0 -translate-x-1/2 border-l-2 border-dashed border-white/75" />
          </div>

          <div className="absolute inset-[5%]">
            <PlayersOnCourt side="left" players={players1} />
            <PlayersOnCourt side="right" players={players2} />
          </div>

          <div
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded bg-white/90 px-1 py-1 text-[8px] font-bold uppercase tracking-wider text-[var(--ink)] [writing-mode:vertical-rl]"
            aria-hidden
          >
            Red
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap gap-1.5 px-4 pb-3.5">
        <span className="chip">
          <IconCategory className="h-3 w-3" />
          {match.category}
        </span>
        <span
          className={`chip ${
            match.branch === "Damas" ? "chip-red" : "chip-blue"
          }`}
        >
          <BranchIcon branch={match.branch} className="h-3 w-3" />
          {match.branch}
        </span>
        {stage && (
          <span className="chip">
            <IconZone className="h-3 w-3" />
            {stage}
          </span>
        )}
        {match.label && (
          <span className="chip">
            <IconTag className="h-3 w-3" />
            {match.label}
          </span>
        )}
      </footer>
    </article>
  );
}
