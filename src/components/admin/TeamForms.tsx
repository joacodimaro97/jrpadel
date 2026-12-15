"use client";

import { useMemo, useTransition } from "react";
import {
  createTeamAction,
  deleteTeamAction,
  updateTeamAction,
} from "@/lib/actions/teams";
import { notifyAction } from "@/lib/toast";
import type { Team, Zone } from "@/lib/types";

export function TeamForms({
  teams,
  zones,
}: {
  teams: Team[];
  zones: Zone[];
}) {
  const [pending, startTransition] = useTransition();

  const byZone = useMemo(() => {
    return zones.map((zone) => ({
      zone,
      teams: teams
        .filter((t) => t.zone_id === zone.id)
        .sort((a, b) => a.seed - b.seed),
    }));
  }, [teams, zones]);

  function run(
    action: (fd: FormData) => Promise<{ error?: string; ok?: boolean }>,
    formData: FormData,
    successMsg: string
  ) {
    startTransition(async () => {
      const res = await action(formData);
      notifyAction(res, successMsg);
    });
  }

  return (
    <div className="space-y-8">
      <form
        className="panel grid gap-4 p-5 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(createTeamAction, new FormData(e.currentTarget), "Equipo creado");
          e.currentTarget.reset();
        }}
      >
        <div className="md:col-span-4">
          <h2 className="font-display text-2xl text-[var(--court)]">
            Nuevo equipo
          </h2>
        </div>
        <div>
          <label className="label">Nombre</label>
          <input name="name" required className="input" />
        </div>
        <div>
          <label className="label">Zona</label>
          <select name="zone_id" required className="input">
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Número (#)</label>
          <input
            name="seed"
            type="number"
            min={1}
            max={4}
            defaultValue={1}
            required
            className="input"
          />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary" disabled={pending}>
            Agregar
          </button>
        </div>
      </form>

      {byZone.map(({ zone, teams: zoneTeams }) => (
        <section key={zone.id} className="space-y-3">
          <h3 className="font-display text-2xl text-[var(--court)]">
            {zone.name}{" "}
            <span className="text-base font-sans text-[var(--muted)]">
              ({zone.slot_count} parejas)
            </span>
          </h3>
          {zoneTeams.map((team) => (
            <form
              key={team.id}
              className="panel grid gap-3 p-4 md:grid-cols-[80px_1fr_180px_auto_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  updateTeamAction,
                  new FormData(e.currentTarget),
                  "Equipo actualizado"
                );
              }}
            >
              <input type="hidden" name="id" value={team.id} />
              <div>
                <label className="label">#</label>
                <input
                  name="seed"
                  type="number"
                  min={1}
                  max={4}
                  defaultValue={team.seed}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="label">Nombre</label>
                <input
                  name="name"
                  defaultValue={team.name}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="label">Zona</label>
                <select
                  name="zone_id"
                  defaultValue={team.zone_id}
                  required
                  className="input"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={pending}
                >
                  Guardar
                </button>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  className="btn-danger"
                  disabled={pending}
                  onClick={() => {
                    if (!confirm(`¿Eliminar ${team.name}?`)) return;
                    const fd = new FormData();
                    fd.set("id", team.id);
                    run(deleteTeamAction, fd, "Equipo eliminado");
                  }}
                >
                  Eliminar
                </button>
              </div>
            </form>
          ))}
          {!zoneTeams.length && (
            <p className="text-sm text-[var(--muted)]">Sin equipos en esta zona.</p>
          )}
        </section>
      ))}
    </div>
  );
}
