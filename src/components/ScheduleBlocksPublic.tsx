"use client";

import { useEffect, useMemo, useState } from "react";
import { IconWhatsApp } from "@/components/Icons";
import { buildDaySlots, scheduleDates } from "@/lib/schedule";
import { formatDate, formatShortDate, formatTime } from "@/lib/time";
import { whatsappReserveUrl } from "@/lib/whatsapp";
import type { Match } from "@/lib/types";

const DAY_START = "12:20";
const DAY_END = "23:00";
const SLOT_MINUTES = 40;

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ScheduleBlocksPublic({ matches }: { matches: Match[] }) {
  const today = todayISO();
  const [slotDate, setSlotDate] = useState(today);
  const [slotFilter, setSlotFilter] = useState<"libres" | "ocupados" | "todos">(
    "libres"
  );

  const daySlotOptions = useMemo(
    () => scheduleDates(matches, today),
    [matches, today]
  );

  const effectiveSlotDate = slotDate < today ? today : slotDate;

  useEffect(() => {
    if (slotDate < today) setSlotDate(today);
  }, [slotDate, today]);

  const daySlots = useMemo(
    () =>
      buildDaySlots(
        matches,
        effectiveSlotDate,
        DAY_START,
        DAY_END,
        SLOT_MINUTES
      ),
    [matches, effectiveSlotDate]
  );

  const freeSlotCount = daySlots.filter((s) => s.free).length;
  const busySlotCount = daySlots.length - freeSlotCount;

  const visibleSlots = useMemo(() => {
    if (slotFilter === "libres") return daySlots.filter((s) => s.free);
    if (slotFilter === "ocupados") return daySlots.filter((s) => !s.free);
    return daySlots;
  }, [daySlots, slotFilter]);

  const dateLabel = formatDate(effectiveSlotDate);

  return (
    <section className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-[var(--court)]">
            Horarios libres
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Referencia desde las {DAY_START}, bloques de {SLOT_MINUTES} min.
            Reservá por WhatsApp el hueco que te sirva.
          </p>
        </div>
        <div
          className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1"
          role="group"
          aria-label="Filtrar horarios"
        >
          {(
            [
              ["libres", "Libres"],
              ["ocupados", "Ocupados"],
              ["todos", "Todos"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                slotFilter === value
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
              aria-pressed={slotFilter === value}
              onClick={() => setSlotFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {daySlotOptions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {daySlotOptions.map((d) => (
            <button
              key={d}
              type="button"
              className={
                d === effectiveSlotDate
                  ? "btn-primary text-xs"
                  : "btn-secondary text-xs"
              }
              onClick={() => setSlotDate(d)}
            >
              {formatShortDate(d)}
            </button>
          ))}
        </div>
      )}

      {daySlots.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          No hay bloques para mostrar en este día.
        </p>
      ) : visibleSlots.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">
          No hay horarios{" "}
          {slotFilter === "libres"
            ? "libres"
            : slotFilter === "ocupados"
              ? "ocupados"
              : ""}{" "}
          para {formatShortDate(effectiveSlotDate)}.
        </p>
      ) : (
        <>
          <p className="text-xs text-[var(--muted)] first-letter:uppercase">
            {dateLabel} · {freeSlotCount} libre
            {freeSlotCount === 1 ? "" : "s"} · {busySlotCount} ocupado
            {busySlotCount === 1 ? "" : "s"}
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleSlots.map((slot) => {
              if (slot.free) {
                const href = whatsappReserveUrl({
                  dateLabel,
                  timeStart: formatTime(slot.start),
                  timeEnd: formatTime(slot.end),
                });
                return (
                  <div
                    key={slot.start}
                    className="flex flex-col rounded-xl border border-dashed border-[var(--ok)]/50 bg-[var(--ok)]/5 px-3 py-3"
                  >
                    <p className="text-xs font-medium uppercase tracking-wide text-[var(--ok)]">
                      Libre
                    </p>
                    <p className="mt-1 font-semibold text-[var(--ink)]">
                      {slot.start} – {slot.end}
                    </p>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary mt-3 inline-flex w-full items-center justify-center gap-1.5 text-xs"
                    >
                      <IconWhatsApp className="h-3.5 w-3.5" />
                      Reservar horario
                    </a>
                  </div>
                );
              }

              const m = slot.matches[0];
              return (
                <div
                  key={slot.start}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-3"
                >
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                    Ocupado
                  </p>
                  <p className="mt-1 font-semibold text-[var(--ink)]">
                    {slot.start} – {slot.end}
                  </p>
                  {m && (
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {m.team1?.name ?? "Por definir"} vs{" "}
                      {m.is_bye ? "BYE" : m.team2?.name ?? "Por definir"}
                      {m.label ? ` · ${m.label}` : ""}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="rounded-xl border border-[var(--warn)]/25 bg-[var(--warn-soft)] px-3 py-2.5 text-xs text-[var(--warn)]">
        La confirmación de la reserva del horario queda pendiente por parte de
        JR Padel.
      </p>
    </section>
  );
}
