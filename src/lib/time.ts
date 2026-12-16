/** Zona horaria del torneo (horarios de partidos son hora Argentina). */
export const TOURNAMENT_TZ = "America/Argentina/Buenos_Aires";

/** Fecha/hora actual en Argentina (sirve en server UTC y en el browser). */
export function argentinaNow(date = new Date()): {
  date: string;
  time: string;
  minutes: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TOURNAMENT_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  const y = get("year");
  const m = get("month");
  const d = get("day");
  let hour = get("hour");
  // Algunos runtimes devuelven "24" para medianoche
  if (hour === "24") hour = "00";
  const minute = get("minute");
  const time = `${hour}:${minute}`;

  return {
    date: `${y}-${m}-${d}`,
    time,
    minutes: timeToMinutes(time),
  };
}

/** Convierte "HH:MM" o "HH:MM:SS" a minutos desde medianoche */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Inicio del partido como Date en hora Argentina (UTC−3). */
export function matchStartDate(matchDate: string, startTime: string): Date {
  const time = formatTime(startTime);
  return new Date(`${matchDate}T${time}:00-03:00`);
}

export function msUntilMatch(
  matchDate: string,
  startTime: string,
  now = new Date()
): number {
  return Math.max(0, matchStartDate(matchDate, startTime).getTime() - now.getTime());
}

/** Ej: 1d 2h 05m · 1:05:09 · 12:05 */
export function formatCountdown(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) {
    return `${days}d ${hours}h ${String(mins).padStart(2, "0")}m`;
  }
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatTime(time: string): string {
  return time.slice(0, 5);
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

const WEEKDAYS_SHORT = ["Dom.", "Lun.", "Mar.", "Mié.", "Jue.", "Vie.", "Sáb."] as const;

/** Ej: Lun. 14/12 */
export function formatShortDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return `${WEEKDAYS_SHORT[dt.getDay()]} ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

/** Ej: Lun. 14/12 18:30 */
export function formatShortDateTime(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = WEEKDAYS_SHORT[dt.getDay()];
  const day = String(d).padStart(2, "0");
  const month = String(m).padStart(2, "0");
  return `${weekday} ${day}/${month} ${formatTime(time)}`;
}

/** Leyenda corta para selects de partidos fuente */
export function formatMatchOption(match: {
  match_date: string;
  start_time: string;
  category: string;
  branch: string;
  label?: string | null;
  is_bye?: boolean;
  team1?: { name: string; seed?: number } | null;
  team2?: { name: string; seed?: number } | null;
}): string {
  const when = formatShortDateTime(match.match_date, match.start_time);
  const t1 = match.team1
    ? match.team1.seed
      ? `#${match.team1.seed} ${match.team1.name}`
      : match.team1.name
    : "?";
  const t2 = match.is_bye
    ? "BYE"
    : match.team2
      ? match.team2.seed
        ? `#${match.team2.seed} ${match.team2.name}`
        : match.team2.name
      : "?";
  const tag = match.label ? ` · ${match.label}` : "";
  return `${when} · ${t1} vs ${t2} · ${match.category} · ${match.branch}${tag}`;
}

export function matchInterval(startTime: string, durationMinutes: number) {
  const start = timeToMinutes(startTime);
  return { start, end: start + durationMinutes };
}

export function intervalsOverlap(
  a: { start: number; end: number },
  b: { start: number; end: number }
) {
  return a.start < b.end && b.start < a.end;
}
