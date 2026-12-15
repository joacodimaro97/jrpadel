import {
  IconCheck,
  IconLive,
  IconPending,
  IconScheduled,
} from "@/components/Icons";
import { getMatchStatus, type Match } from "@/lib/types";

const styles = {
  en_juego: "bg-[var(--ok-soft)] text-[var(--ok)]",
  programado: "bg-[var(--jr-blue-soft)] text-[var(--jr-blue)]",
  pendiente: "bg-[var(--warn-soft)] text-[var(--warn)]",
  finalizado: "bg-[var(--surface-2)] text-[var(--ink)]",
  bye: "bg-[var(--surface-2)] text-[var(--muted)]",
} as const;

const labels = {
  en_juego: "En juego",
  programado: "Programado",
  pendiente: "Pendiente",
  finalizado: "Finalizado",
  bye: "BYE",
} as const;

function StatusIcon({ status }: { status: keyof typeof styles }) {
  const cls = "h-3 w-3";
  if (status === "en_juego") return <span className="live-dot" aria-hidden />;
  if (status === "programado") return <IconScheduled className={cls} />;
  if (status === "pendiente") return <IconPending className={cls} />;
  if (status === "finalizado") return <IconCheck className={cls} />;
  return <IconLive className={cls} />;
}

export function StatusBadge({
  match,
}: {
  match: Pick<
    Match,
    | "games_team1"
    | "games_team2"
    | "team1_id"
    | "team2_id"
    | "is_bye"
    | "is_live"
    | "winner_id"
  >;
}) {
  const status = getMatchStatus(match);
  return (
    <span className={`badge gap-1.5 ${styles[status]}`}>
      <StatusIcon status={status} />
      {labels[status]}
    </span>
  );
}
