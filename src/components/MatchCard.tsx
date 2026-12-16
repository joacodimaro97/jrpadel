import {
  BranchIcon,
  IconCalendar,
  IconCategory,
  IconClock,
  IconTag,
  IconWin,
  IconZone,
} from "@/components/Icons";
import { LiveCourtMatch } from "@/components/LiveCourtMatch";
import { StatusBadge } from "@/components/StatusBadge";
import { findPair, formatPairNames } from "@/lib/pairs";
import {
  BRACKET_STAGE_LABELS,
  getMatchStatus,
  type Match,
  type TeamPair,
} from "@/lib/types";
import { formatShortDate, formatTime } from "@/lib/time";

function TeamRow({
  name,
  players,
  score,
  outcome,
}: {
  name: string;
  players: string | null;
  score: number | null;
  outcome: "win" | "loss" | null;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p
          className={`flex items-center gap-2 truncate text-[15px] font-semibold ${
            outcome === "loss" ? "text-[var(--muted)]" : "text-[var(--ink)]"
          }`}
        >
          {name}
          {outcome === "win" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ok-soft)] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-[var(--ok)]">
              <IconWin className="h-3 w-3" />
              Gana
            </span>
          )}
        </p>
        {players && (
          <p className="truncate text-xs text-[var(--muted)]">{players}</p>
        )}
      </div>
      {score != null && (
        <span
          className={`font-display text-2xl tabular-nums ${
            outcome === "win" ? "text-[var(--ink)]" : "text-[var(--muted)]"
          }`}
        >
          {score}
        </span>
      )}
    </div>
  );
}

export function MatchCard({
  match,
  pairs = [],
  featured = false,
}: {
  match: Match;
  pairs?: TeamPair[];
  /** Destaca en cancha: en juego, o próximo con countdown */
  featured?: boolean;
}) {
  const status = getMatchStatus(match);
  const live = status === "en_juego";
  const finished = status === "finalizado";

  if (live) {
    return <LiveCourtMatch match={match} pairs={pairs} mode="live" />;
  }

  if (featured) {
    return <LiveCourtMatch match={match} pairs={pairs} mode="countdown" />;
  }

  const players1 = formatPairNames(
    findPair(pairs, match.team1_id, match.category, match.branch)
  );
  const players2 = match.is_bye
    ? null
    : formatPairNames(
        findPair(pairs, match.team2_id, match.category, match.branch)
      );

  const outcome = (teamId: string | null) =>
    finished && match.winner_id
      ? match.winner_id === teamId
        ? "win"
        : "loss"
      : null;

  const stage =
    match.phase === "llave"
      ? match.bracket_stage
        ? BRACKET_STAGE_LABELS[match.bracket_stage]
        : "Llave"
      : match.zone?.name ?? null;

  return (
    <article
      className={`panel overflow-hidden transition duration-150 hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:shadow-md ${
        live
          ? "border-[var(--ok)]/40 ring-1 ring-[var(--ok)]/20 hover:border-[var(--ok)]/60"
          : ""
      }`}
    >
      <header
        className={`flex items-center justify-between gap-2 border-b px-4 py-2.5 ${
          live
            ? "border-[var(--ok)]/20 bg-[var(--ok-soft)]"
            : "border-[var(--line)] bg-[var(--surface-2)]/50"
        }`}
      >
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1 font-display text-base tabular-nums text-[var(--ink)]">
            <IconClock className="h-3.5 w-3.5 text-[var(--muted)]" />
            {formatTime(match.start_time)}
          </span>
          <span className="inline-flex items-center gap-1">
            <IconCalendar className="h-3.5 w-3.5" />
            {formatShortDate(match.match_date)}
          </span>
          <span aria-hidden>·</span>
          <span>{match.duration_minutes} min</span>
        </p>
        <StatusBadge match={match} />
      </header>

      <div className="space-y-2.5 px-4 py-3.5">
        <TeamRow
          name={match.team1?.name ?? "Por definir"}
          players={players1}
          score={match.games_team1}
          outcome={outcome(match.team1_id)}
        />
        <div className="h-px bg-[var(--line)]" />
        <TeamRow
          name={match.is_bye ? "BYE" : match.team2?.name ?? "Por definir"}
          players={players2}
          score={match.games_team2}
          outcome={match.is_bye ? null : outcome(match.team2_id)}
        />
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
