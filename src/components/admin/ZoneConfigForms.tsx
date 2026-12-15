"use client";

import { useState, useTransition } from "react";
import { updateZoneAction } from "@/lib/actions/zones";
import { notifyAction } from "@/lib/toast";
import {
  defaultPairings,
  pairingLabel,
  type Zone,
  type ZonePairing,
} from "@/lib/types";

export function ZoneConfigForms({ zones }: { zones: Zone[] }) {
  const [pending, startTransition] = useTransition();
  const [drafts, setDrafts] = useState<Record<string, Zone>>(() =>
    Object.fromEntries(zones.map((z) => [z.id, structuredClone(z)]))
  );

  function updateDraft(id: string, patch: Partial<Zone>) {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  }

  function setSlotCount(zone: Zone, slot_count: 3 | 4) {
    const current = drafts[zone.id] ?? zone;
    const pairings =
      current.pairings.length > 0 &&
      current.pairings.every((p) => p.seed_a <= slot_count && p.seed_b <= slot_count)
        ? current.pairings
        : defaultPairings(slot_count);
    updateDraft(zone.id, { slot_count, pairings });
  }

  function updatePairing(
    zoneId: string,
    index: number,
    field: keyof ZonePairing,
    value: number
  ) {
    const zone = drafts[zoneId];
    const pairings = zone.pairings.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    updateDraft(zoneId, { pairings });
  }

  function addPairing(zoneId: string) {
    const zone = drafts[zoneId];
    updateDraft(zoneId, {
      pairings: [...zone.pairings, { seed_a: 1, seed_b: zone.slot_count }],
    });
  }

  function removePairing(zoneId: string, index: number) {
    const zone = drafts[zoneId];
    updateDraft(zoneId, {
      pairings: zone.pairings.filter((_, i) => i !== index),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-3xl text-[var(--court)]">
          Zonas y cruces
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          4 parejas: primera ronda 1vs4 y 2vs3; después gan vs gan / perd vs
          perd. 3 parejas: todos contra todos (1vs2, 2vs3, 1vs3).
        </p>
      </div>

      {zones.map((zone) => {
        const draft = drafts[zone.id] ?? zone;
        return (
          <form
            key={zone.id}
            className="panel space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData();
              fd.set("id", zone.id);
              fd.set("slot_count", String(draft.slot_count));
              fd.set("pairings", JSON.stringify(draft.pairings));
              startTransition(async () => {
                const res = await updateZoneAction(fd);
                notifyAction(res, `${zone.name} actualizada`);
              });
            }}
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-[var(--court)]">
                  {zone.name}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Cruces actuales:{" "}
                  {draft.pairings.map(pairingLabel).join(" · ") || "ninguno"}
                </p>
              </div>
              <div>
                <label className="label">Parejas en la zona</label>
                <select
                  className="input w-auto"
                  value={draft.slot_count}
                  onChange={(e) =>
                    setSlotCount(zone, Number(e.target.value) as 3 | 4)
                  }
                >
                  <option value={3}>3 parejas</option>
                  <option value={4}>4 parejas</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <p className="label mb-0">Cruces de primera ronda</p>
              {draft.pairings.map((p, index) => (
                <div
                  key={`${zone.id}-${index}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  <select
                    className="input w-20"
                    value={p.seed_a}
                    onChange={(e) =>
                      updatePairing(
                        zone.id,
                        index,
                        "seed_a",
                        Number(e.target.value)
                      )
                    }
                  >
                    {Array.from({ length: draft.slot_count }, (_, i) => i + 1).map(
                      (n) => (
                        <option key={n} value={n}>
                          #{n}
                        </option>
                      )
                    )}
                  </select>
                  <span className="text-sm font-semibold text-[var(--muted)]">
                    vs
                  </span>
                  <select
                    className="input w-20"
                    value={p.seed_b}
                    onChange={(e) =>
                      updatePairing(
                        zone.id,
                        index,
                        "seed_b",
                        Number(e.target.value)
                      )
                    }
                  >
                    {Array.from({ length: draft.slot_count }, (_, i) => i + 1).map(
                      (n) => (
                        <option key={n} value={n}>
                          #{n}
                        </option>
                      )
                    )}
                  </select>
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => removePairing(zone.id, index)}
                    disabled={draft.pairings.length <= 1}
                  >
                    Quitar
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => addPairing(zone.id)}
              >
                + Agregar cruce
              </button>
            </div>

            <button type="submit" className="btn-primary" disabled={pending}>
              Guardar {zone.name}
            </button>
          </form>
        );
      })}
    </div>
  );
}
