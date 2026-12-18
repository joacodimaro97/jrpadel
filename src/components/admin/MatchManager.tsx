"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import {
  createMatchAction,
  deleteMatchAction,
  setMatchLiveAction,
  updateMatchAction,
} from "@/lib/actions/matches";
import { findScheduleConflicts } from "@/lib/conflicts";
import { buildDaySlots, scheduleDates } from "@/lib/schedule";
import {
  BRANCHES,
  BRACKET_STAGE_LABELS,
  CATEGORIES,
  getMatchStatus,
  pairingLabel,
  type Branch,
  type BracketStage,
  type Category,
  type CrossRule,
  type CupSide,
  type Match,
  type Team,
  type TeamPair,
  type Zone,
  type ZonePairing,
} from "@/lib/types";
import {
  CUPS,
  CUP_LABELS,
  CUP_SLOTS,
  CUP_SLOT_LABELS,
  buildCupContext,
  cupMatchLabel,
  cupMatches,
  cupSides,
  cupSlotCrossRule,
  cupSlotStage,
  detectCupSlot,
  type Cup,
  type CupSlot,
} from "@/lib/cup-matches";
import { IconCup } from "@/components/Icons";
import { PendingCrossesPanel } from "@/components/admin/PendingCrossesPanel";
import { MatchProgressStrip } from "@/components/MatchProgressStrip";
import { computeMatchProgress } from "@/lib/match-progress";
import { findPair, formatPairNames } from "@/lib/pairs";
import { notifyAction } from "@/lib/toast";
import {
  formatDate,
  formatMatchOption,
  formatShortDate,
  formatShortDateTime,
  formatTime,
} from "@/lib/time";

function matchWinnerId(m: Match | undefined): string | null {
  if (!m) return null;
  if (m.winner_id) return m.winner_id;
  if (m.is_bye && m.team1_id) return m.team1_id;
  if (m.games_team1 != null && m.games_team2 != null) {
    if (m.games_team1 > m.games_team2) return m.team1_id;
    if (m.games_team2 > m.games_team1) return m.team2_id;
  }
  return null;
}

function matchLoserId(m: Match | undefined): string | null {
  if (!m) return null;
  const winner = matchWinnerId(m);
  if (!winner) return null;
  if (m.is_bye) return null;
  if (winner === m.team1_id) return m.team2_id;
  if (winner === m.team2_id) return m.team1_id;
  return null;
}

function pickFromCross(
  rule: CrossRule,
  source: Match | undefined
): string | null {
  return rule === "ganadores" ? matchWinnerId(source) : matchLoserId(source);
}

function teamLabel(teams: Team[], id: string | null): string {
  if (!id) return "pendiente de resultado";
  const t = teams.find((x) => x.id === id);
  return t ? `#${t.seed} ${t.name}` : "equipo";
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sortBySchedule(a: Match, b: Match) {
  const byDate = a.match_date.localeCompare(b.match_date);
  if (byDate !== 0) return byDate;
  return a.start_time.localeCompare(b.start_time);
}

function groupByDate(list: Match[], newestFirst = false) {
  const map = new Map<string, Match[]>();
  for (const m of list) {
    const bucket = map.get(m.match_date) ?? [];
    bucket.push(m);
    map.set(m.match_date, bucket);
  }
  return [...map.entries()].sort(([a], [b]) =>
    newestFirst ? b.localeCompare(a) : a.localeCompare(b)
  );
}

const emptyForm = {
  match_date: "",
  start_time: "18:00",
  duration_minutes: "40",
  category: "8VA",
  branch: "Caballeros",
  phase: "zona" as "zona" | "llave",
  bracket_stage: "" as "" | BracketStage,
  is_bye: false,
  team1_id: "",
  team2_id: "",
  zone_id: "",
  label: "",
  source_match_a_id: "",
  source_match_b_id: "",
  cross_rule: "",
  notes: "",
  cup: "oro" as Cup,
  cup_slot: "semi1" as CupSlot,
};

type MatchForm = typeof emptyForm;

function sideOptionLabel(side: CupSide): string {
  return `${side.label} · ${side.team_name}${
    side.pair_names ? ` (${side.pair_names})` : ""
  }`;
}

export function MatchManager({
  matches,
  teams,
  zones,
  pairs = [],
}: {
  matches: Match[];
  teams: Team[];
  zones: Zone[];
  pairs?: TeamPair[];
}) {
  const [editing, setEditing] = useState<Match | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [finishedOpen, setFinishedOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const today = todayISO();
  const [slotDate, setSlotDate] = useState(today);
  const [slotDayStart, setSlotDayStart] = useState("12:20");
  const [slotDayEnd, setSlotDayEnd] = useState("23:00");
  const [slotDuration, setSlotDuration] = useState("40");
  const [slotFilter, setSlotFilter] = useState<"libres" | "ocupados" | "todos">(
    "libres"
  );

  const selectedZone = useMemo(
    () => zones.find((z) => z.id === form.zone_id) ?? null,
    [zones, form.zone_id]
  );

  const teamsInZone = useMemo(() => {
    if (!form.zone_id) return [];
    return teams
      .filter((t) => t.zone_id === form.zone_id)
      .sort((a, b) => a.seed - b.seed || a.name.localeCompare(b.name));
  }, [teams, form.zone_id]);

  const pairingLegend = useMemo(() => {
    if (!selectedZone?.pairings?.length) return null;

    const bySeed = (seed: number) =>
      teamsInZone.find((t) => t.seed === seed) ?? null;
    const nameOf = (seed: number) => {
      const team = bySeed(seed);
      return team ? `#${seed} ${team.name}` : `#${seed} (sin equipo)`;
    };

    const playingSeeds = new Set<number>();
    const rows = selectedZone.pairings.map((p) => {
      playingSeeds.add(p.seed_a);
      playingSeeds.add(p.seed_b);
      return {
        key: `${p.seed_a}-${p.seed_b}`,
        label: pairingLabel(p),
        teamA: nameOf(p.seed_a),
        teamB: nameOf(p.seed_b),
        missing: !bySeed(p.seed_a) || !bySeed(p.seed_b),
      };
    });

    const resting = teamsInZone.filter((t) => !playingSeeds.has(t.seed));
    const missingSlots = Array.from(
      { length: selectedZone.slot_count },
      (_, i) => i + 1
    ).filter(
      (seed) => !playingSeeds.has(seed) && !teamsInZone.some((t) => t.seed === seed)
    );

    return { rows, resting, missingSlots };
  }, [selectedZone, teamsInZone]);

  function applyPairing(pairing: ZonePairing) {
    if (!form.zone_id) return;
    const t1 = teamsInZone.find((t) => t.seed === pairing.seed_a);
    const t2 = teamsInZone.find((t) => t.seed === pairing.seed_b);
    setForm((prev) => ({
      ...prev,
      team1_id: t1?.id ?? "",
      team2_id: t2?.id ?? "",
      label: pairingLabel(pairing),
    }));
  }

  const previewConflicts = useMemo(() => {
    if (!form.match_date || !form.start_time) return [];
    return findScheduleConflicts(
      {
        id: editing?.id ?? "new",
        match_date: form.match_date,
        start_time: form.start_time,
        duration_minutes: Number(form.duration_minutes) || 40,
        team1_id: form.team1_id || null,
        team2_id: form.team2_id || null,
      },
      matches
    );
  }, [form, matches, editing]);

  function setZone(zoneId: string) {
    const allowed = new Set(
      teams.filter((t) => zoneId && t.zone_id === zoneId).map((t) => t.id)
    );
    setForm((prev) => ({
      ...prev,
      zone_id: zoneId,
      team1_id: allowed.has(prev.team1_id) ? prev.team1_id : "",
      team2_id: allowed.has(prev.team2_id) ? prev.team2_id : "",
    }));
  }

  const cupContextFor = useCallback(
    (category: string, branch: string) =>
      buildCupContext({
        zones,
        teams,
        pairs,
        matches,
        category: category as Category,
        branch: branch as Branch,
      }),
    [zones, teams, pairs, matches]
  );

  const cupCtx = useMemo(
    () => cupContextFor(form.category, form.branch),
    [cupContextFor, form.category, form.branch]
  );
  const cupBracket = cupCtx.brackets[form.cup];
  const cupTeamSides = useMemo(
    () => cupSides(cupBracket).filter((s) => s.team_id),
    [cupBracket]
  );

  const existingCupMatches = useMemo(
    () =>
      cupMatches({
        matches,
        ctx: cupCtx,
        cup: form.cup,
        category: form.category as Category,
        branch: form.branch as Branch,
      }).filter((x) => x.match.id !== editing?.id),
    [matches, cupCtx, form.cup, form.category, form.branch, editing?.id]
  );

  const isCupSemi = form.cup_slot === "semi1" || form.cup_slot === "semi2";

  /** Completa etapa, etiqueta, equipos y partidos fuente según copa + cruce. */
  function withCupSlot(next: MatchForm): MatchForm {
    const ctx = cupContextFor(next.category, next.branch);
    const slot = next.cup_slot;
    const base: MatchForm = {
      ...next,
      phase: "llave",
      zone_id: "",
      is_bye: false,
      bracket_stage: cupSlotStage(slot),
      cross_rule: cupSlotCrossRule(slot) ?? "",
      label: cupMatchLabel(next.cup, slot),
    };
    if (slot === "semi1" || slot === "semi2") {
      const semi = ctx.brackets[next.cup].semis[slot === "semi1" ? 0 : 1];
      return {
        ...base,
        team1_id: semi.side_a.team_id ?? "",
        team2_id: semi.side_b.team_id ?? "",
        source_match_a_id: "",
        source_match_b_id: "",
      };
    }
    const existing = cupMatches({
      matches,
      ctx,
      cup: next.cup,
      category: next.category as Category,
      branch: next.branch as Branch,
    }).filter((x) => x.match.id !== editing?.id);
    const semiId = (s: CupSlot) =>
      existing.find((x) => x.slot === s)?.match.id ?? "";
    return {
      ...base,
      team1_id: "",
      team2_id: "",
      source_match_a_id: semiId("semi1"),
      source_match_b_id: semiId("semi2"),
    };
  }

  function updateForm(patch: Partial<MatchForm>) {
    const next = { ...form, ...patch };
    const recalcCup =
      next.phase === "llave" &&
      ("category" in patch ||
        "branch" in patch ||
        "cup" in patch ||
        "cup_slot" in patch);
    setForm(recalcCup ? withCupSlot(next) : next);
  }

  function switchPhase(phase: MatchForm["phase"]) {
    if (phase === form.phase) return;
    const cleared: MatchForm = {
      ...form,
      phase,
      bracket_stage: "",
      cross_rule: "",
      source_match_a_id: "",
      source_match_b_id: "",
      team1_id: "",
      team2_id: "",
      zone_id: "",
      label: "",
      is_bye: false,
    };
    setForm(phase === "llave" ? withCupSlot(cleared) : cleared);
  }

  /**
   * Zona: partidos de la misma zona, categoría y rama. En zona de 4,
   * gan vs gan / perd vs perd solo pueden tomar la 1ª ronda (1vs4, 2vs3).
   * Llave: solo las semifinales de la copa elegida.
   */
  const sourceMatchOptions = useMemo(() => {
    if (form.phase === "llave") {
      return existingCupMatches
        .filter((x) => x.slot === "semi1" || x.slot === "semi2")
        .map((x) => x.match);
    }
    return matches.filter((m) => {
      if (editing?.id && m.id === editing.id) return false;
      if (m.phase === "llave") return false;
      if (m.category !== form.category) return false;
      if (m.branch !== form.branch) return false;
      if (form.zone_id && m.zone_id !== form.zone_id) return false;
      if (form.cross_rule && m.cross_rule) return false;
      return true;
    });
  }, [
    matches,
    existingCupMatches,
    editing?.id,
    form.category,
    form.branch,
    form.phase,
    form.zone_id,
    form.cross_rule,
  ]);

  // Si cambian filtros, limpiar fuentes que ya no aplican
  useEffect(() => {
    const ids = new Set(sourceMatchOptions.map((m) => m.id));
    setForm((prev) => {
      const aOk = !prev.source_match_a_id || ids.has(prev.source_match_a_id);
      const bOk = !prev.source_match_b_id || ids.has(prev.source_match_b_id);
      if (aOk && bOk) return prev;
      return {
        ...prev,
        source_match_a_id: aOk ? prev.source_match_a_id : "",
        source_match_b_id: bOk ? prev.source_match_b_id : "",
      };
    });
  }, [sourceMatchOptions]);

  const crossPreview = useMemo(() => {
    if (
      !form.cross_rule ||
      !form.source_match_a_id ||
      !form.source_match_b_id
    ) {
      return null;
    }
    const rule = form.cross_rule as CrossRule;
    const a = matches.find((m) => m.id === form.source_match_a_id);
    const b = matches.find((m) => m.id === form.source_match_b_id);
    const t1 = pickFromCross(rule, a);
    const t2 = pickFromCross(rule, b);
    return {
      rule,
      team1_id: t1,
      team2_id: t2,
      label1: teamLabel(teams, t1),
      label2: teamLabel(teams, t2),
      ready: Boolean(t1 && t2),
      waiting: !t1 || !t2,
    };
  }, [
    form.cross_rule,
    form.source_match_a_id,
    form.source_match_b_id,
    matches,
    teams,
  ]);

  // Autocompletar equipos al elegir fuentes con resultado
  useEffect(() => {
    if (!crossPreview) return;
    setForm((prev) => {
      const next1 = crossPreview.team1_id ?? "";
      const next2 = crossPreview.team2_id ?? "";
      if (prev.team1_id === next1 && prev.team2_id === next2) return prev;
      return { ...prev, team1_id: next1, team2_id: next2 };
    });
  }, [crossPreview]);

  function loadEdit(m: Match) {
    setEditing(m);
    const cupInfo =
      m.phase === "llave"
        ? detectCupSlot(m, cupContextFor(m.category, m.branch))
        : null;
    setForm({
      cup: cupInfo?.cup ?? "oro",
      cup_slot:
        cupInfo?.slot ?? (m.bracket_stage === "final" ? "final" : "semi1"),
      match_date: m.match_date,
      start_time: formatTime(m.start_time),
      duration_minutes: String(m.duration_minutes),
      category: m.category,
      branch: m.branch,
      phase: m.phase ?? "zona",
      bracket_stage: m.bracket_stage ?? "",
      is_bye: Boolean(m.is_bye),
      team1_id: m.team1_id ?? "",
      team2_id: m.team2_id ?? "",
      zone_id: m.zone_id ?? "",
      label: m.label ?? "",
      source_match_a_id: m.source_match_a_id ?? "",
      source_match_b_id: m.source_match_b_id ?? "",
      cross_rule: m.cross_rule ?? "",
      notes: m.notes ?? "",
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(false);
  }

  function openNewForm(prefill?: {
    match_date?: string;
    start_time?: string;
    duration_minutes?: string;
  }) {
    setEditing(null);
    setForm({
      ...emptyForm,
      match_date: prefill?.match_date ?? "",
      start_time: prefill?.start_time ?? emptyForm.start_time,
      duration_minutes: prefill?.duration_minutes ?? emptyForm.duration_minutes,
    });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const daySlotOptions = useMemo(
    () => scheduleDates(matches, today),
    [matches, today]
  );

  const effectiveSlotDate = slotDate < today ? today : slotDate;

  // No quedarse en un día pasado (p. ej. si cambió la fecha del sistema)
  useEffect(() => {
    if (slotDate < today) setSlotDate(today);
  }, [slotDate, today]);

  const daySlots = useMemo(
    () =>
      buildDaySlots(
        matches,
        effectiveSlotDate,
        slotDayStart,
        slotDayEnd,
        Number(slotDuration) || 40
      ),
    [matches, effectiveSlotDate, slotDayStart, slotDayEnd, slotDuration]
  );

  const freeSlotCount = daySlots.filter((s) => s.free).length;
  const busySlotCount = daySlots.length - freeSlotCount;
  const visibleSlots = useMemo(() => {
    if (slotFilter === "libres") return daySlots.filter((s) => s.free);
    if (slotFilter === "ocupados") return daySlots.filter((s) => !s.free);
    return daySlots;
  }, [daySlots, slotFilter]);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = editing
        ? await updateMatchAction(fd)
        : await createMatchAction(fd);
      const ok = notifyAction(
        res,
        editing ? "Partido actualizado" : "Partido creado"
      );
      if (ok) reset();
    });
  }

  const { live, upcoming, finished } = useMemo(() => {
    const liveList: Match[] = [];
    const upcomingList: Match[] = [];
    const finishedList: Match[] = [];

    for (const m of matches) {
      const status = getMatchStatus(m);
      if (status === "en_juego") {
        liveList.push(m);
        continue;
      }
      if (status === "finalizado" || status === "bye") {
        finishedList.push(m);
        continue;
      }
      if (m.match_date >= today) {
        upcomingList.push(m);
      }
    }

    liveList.sort(sortBySchedule);
    upcomingList.sort(sortBySchedule);
    finishedList.sort((a, b) => {
      const byDate = b.match_date.localeCompare(a.match_date);
      if (byDate !== 0) return byDate;
      return b.start_time.localeCompare(a.start_time);
    });

    return {
      live: liveList,
      upcoming: upcomingList,
      finished: finishedList,
    };
  }, [matches, today]);

  const upcomingByDate = groupByDate(upcoming);
  const finishedByDate = groupByDate(finished, true);

  function renderMatchRow(m: Match) {
    return (
      <div
        key={m.id}
        className={`panel flex flex-wrap items-center justify-between gap-3 p-4 ${
          m.is_live === true && m.games_team1 == null
            ? "border-[var(--ok)]/40 ring-1 ring-[var(--ok)]/20"
            : ""
        }`}
      >
        <div>
          <p className="text-xs tracking-wide text-[var(--muted)]">
            {formatShortDateTime(m.match_date, m.start_time)} ·{" "}
            {m.duration_minutes} min ·{" "}
            {m.phase === "llave"
              ? m.bracket_stage
                ? BRACKET_STAGE_LABELS[m.bracket_stage]
                : "Llave"
              : m.zone?.name ?? "Zona"}
            {m.label ? ` · ${m.label}` : ""}
            {m.is_live === true && m.games_team1 == null ? (
              <span className="ml-2 inline-flex items-center gap-1 font-medium text-[var(--ok)]">
                <span className="live-dot" aria-hidden />
                En juego
              </span>
            ) : null}
          </p>
          <p className="mt-1 font-semibold">
            {m.team1?.name ?? "Por definir"} vs{" "}
            {m.is_bye ? "BYE" : m.team2?.name ?? "Por definir"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {m.category} · {m.branch}
          </p>
          {(formatPairNames(
            findPair(pairs, m.team1_id, m.category, m.branch)
          ) ||
            (!m.is_bye &&
              formatPairNames(
                findPair(pairs, m.team2_id, m.category, m.branch)
              ))) && (
            <div className="mt-1 space-y-0.5 text-xs text-[var(--muted)]">
              {formatPairNames(
                findPair(pairs, m.team1_id, m.category, m.branch)
              ) && (
                <p>
                  {m.team1?.name}:{" "}
                  {formatPairNames(
                    findPair(pairs, m.team1_id, m.category, m.branch)
                  )}
                </p>
              )}
              {!m.is_bye &&
                formatPairNames(
                  findPair(pairs, m.team2_id, m.category, m.branch)
                ) && (
                  <p>
                    {m.team2?.name}:{" "}
                    {formatPairNames(
                      findPair(pairs, m.team2_id, m.category, m.branch)
                    )}
                  </p>
                )}
            </div>
          )}
          {m.cross_rule && (
            <p className="mt-1 text-xs text-[var(--muted)]">
              Cruce automático: {m.cross_rule}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {!m.is_bye &&
            m.games_team1 == null &&
            m.team1_id &&
            m.team2_id && (
              <button
                type="button"
                className={
                  m.is_live === true
                    ? "btn-secondary border-[var(--ok)]/40 text-[var(--ok)]"
                    : "btn-secondary"
                }
                disabled={pending}
                onClick={() => {
                  const fd = new FormData();
                  fd.set("id", m.id);
                  fd.set("is_live", m.is_live === true ? "0" : "1");
                  startTransition(async () => {
                    const res = await setMatchLiveAction(fd);
                    notifyAction(
                      res,
                      m.is_live === true
                        ? "Ya no está en juego"
                        : "Partido en juego"
                    );
                  });
                }}
              >
                {m.is_live === true ? (
                  <>
                    <span className="live-dot mr-1.5" aria-hidden />
                    Quitar en juego
                  </>
                ) : (
                  "Marcar en juego"
                )}
              </button>
            )}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => loadEdit(m)}
          >
            Editar
          </button>
          <button
            type="button"
            className="btn-danger"
            disabled={pending}
            onClick={() => {
              if (!confirm("¿Eliminar este partido?")) return;
              const fd = new FormData();
              fd.set("id", m.id);
              startTransition(async () => {
                const res = await deleteMatchAction(fd);
                notifyAction(res, "Partido eliminado");
              });
            }}
          >
            Eliminar
          </button>
        </div>
      </div>
    );
  }

  const progress = useMemo(
    () => computeMatchProgress({ zones, teams, pairs, matches }),
    [zones, teams, pairs, matches]
  );

  return (
    <div className="space-y-8">
      <MatchProgressStrip progress={progress} />

      {!formOpen ? (
        <button
          type="button"
          className="btn-primary"
          onClick={() => openNewForm()}
        >
          Nuevo partido
        </button>
      ) : (
      <form onSubmit={onSubmit} className="panel grid gap-4 p-5 md:grid-cols-3">
        {editing && <input type="hidden" name="id" value={editing.id} />}
        <div className="md:col-span-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-[var(--court)]">
            {editing ? "Editar partido" : "Nuevo partido"}
          </h2>
          <button type="button" className="btn-secondary" onClick={reset}>
            {editing ? "Cancelar" : "Cerrar"}
          </button>
        </div>

        <input type="hidden" name="phase" value={form.phase} />
        <div
          className="md:col-span-3 inline-flex w-fit rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1"
          role="tablist"
          aria-label="Tipo de partido"
        >
          {(
            [
              ["zona", "Zona"],
              ["llave", "Llave eliminatoria"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={form.phase === value}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                form.phase === value
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
              onClick={() => switchPhase(value)}
            >
              {text}
            </button>
          ))}
        </div>

        <div>
          <label className="label">Día</label>
          <input
            type="date"
            name="match_date"
            required
            className="input"
            value={form.match_date}
            onChange={(e) => setForm({ ...form, match_date: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Horario</label>
          <input
            type="time"
            name="start_time"
            required
            className="input"
            value={form.start_time}
            onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Duración (min)</label>
          <input
            type="number"
            name="duration_minutes"
            min={10}
            max={180}
            required
            className="input"
            value={form.duration_minutes}
            onChange={(e) =>
              setForm({ ...form, duration_minutes: e.target.value })
            }
          />
        </div>

        <div>
          <label className="label">Categoría</label>
          <select
            name="category"
            className="input"
            value={form.category}
            onChange={(e) => updateForm({ category: e.target.value })}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Rama</label>
          <select
            name="branch"
            className="input"
            value={form.branch}
            onChange={(e) => updateForm({ branch: e.target.value })}
          >
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {form.phase === "zona" && (
          <div>
            <label className="label">Zona</label>
            <select
              name="zone_id"
              className="input"
              value={form.zone_id}
              onChange={(e) => setZone(e.target.value)}
            >
              <option value="">Elegí zona</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} ({z.slot_count} parejas)
                </option>
              ))}
            </select>
          </div>
        )}

        {form.phase === "llave" && (
          <>
            <input type="hidden" name="zone_id" value="" />
            <input type="hidden" name="bracket_stage" value={form.bracket_stage} />
            <input type="hidden" name="cross_rule" value={form.cross_rule} />
            <div>
              <label className="label">Cruce</label>
              <select
                className="input"
                value={form.cup_slot}
                onChange={(e) =>
                  updateForm({ cup_slot: e.target.value as CupSlot })
                }
              >
                {CUP_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {CUP_SLOT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-3 rounded-xl border border-dashed border-[var(--jr-blue)]/30 bg-[var(--jr-blue-soft)] p-4">
              <div className="flex flex-wrap gap-2">
                {CUPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`inline-flex items-center gap-1.5 text-sm ${
                      form.cup === c ? "btn-primary" : "btn-secondary"
                    }`}
                    aria-pressed={form.cup === c}
                    onClick={() => updateForm({ cup: c })}
                  >
                    <IconCup
                      variant={c === "oro" ? "gold" : "silver"}
                      className="h-4 w-4"
                    />
                    {CUP_LABELS[c]}
                  </button>
                ))}
              </div>

              <p className="text-xs text-[var(--muted)]">
                {form.cup === "oro"
                  ? "Juegan 1º y 2º de cada zona. Semis y final a 9 games, perdedores a 6."
                  : "Juegan 3º y 4º de cada zona. Todo a 6 games."}
              </p>

              {!cupCtx.ready ? (
                <p className="text-sm text-[var(--jr-red)]">
                  Hacen falta dos zonas configuradas para armar las copas.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {cupBracket.semis.map((semi, i) => {
                    const slot: CupSlot = i === 0 ? "semi1" : "semi2";
                    const created = existingCupMatches.some(
                      (x) => x.slot === slot
                    );
                    return (
                      <div
                        key={semi.id}
                        className={`rounded-lg border bg-[var(--surface)] px-3 py-2 text-sm ${
                          form.cup_slot === slot
                            ? "border-[var(--jr-blue)]"
                            : "border-[var(--line)]"
                        }`}
                      >
                        <p className="text-xs font-medium text-[var(--muted)]">
                          {semi.label}
                          {created ? " · ya creada" : ""}
                        </p>
                        <p className="mt-0.5 text-[var(--ink)]">
                          {semi.side_a.team_name ?? semi.side_a.label}{" "}
                          <span className="text-[var(--muted)]">vs</span>{" "}
                          {semi.side_b.team_name ?? semi.side_b.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {cupCtx.ready && cupTeamSides.length < 4 && (
                <p className="text-xs text-[var(--warn)]">
                  Faltan resultados de zona en {form.category} · {form.branch}:
                  todavía no están definidos los 4 clasificados a esta copa.
                </p>
              )}
            </div>
          </>
        )}

        {form.phase === "zona" && selectedZone && pairingLegend && (
          <div className="md:col-span-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-3">
            <p className="label mb-2">
              Primera ronda de zona ({selectedZone.name})
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedZone.pairings.map((p) => (
                <button
                  key={`${p.seed_a}-${p.seed_b}`}
                  type="button"
                  className="btn-secondary text-xs"
                  onClick={() => applyPairing(p)}
                >
                  {pairingLabel(p)}
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-[var(--line)] pt-3 text-sm">
              <p className="text-xs font-medium text-[var(--muted)]">Leyenda</p>
              {pairingLegend.rows.map((row) => (
                <p
                  key={row.key}
                  className={
                    row.missing
                      ? "text-[var(--jr-red)]"
                      : "text-[var(--ink)]"
                  }
                >
                  <span className="font-medium text-[var(--jr-blue)]">
                    {row.label}:
                  </span>{" "}
                  {row.teamA} <span className="text-[var(--muted)]">vs</span>{" "}
                  {row.teamB}
                </p>
              ))}
              {pairingLegend.resting.length > 0 && (
                <p className="text-[var(--muted)]">
                  <span className="font-medium">No juegan en estos cruces:</span>{" "}
                  {pairingLegend.resting
                    .map((t) => `#${t.seed} ${t.name}`)
                    .join(" · ")}
                </p>
              )}
              {pairingLegend.missingSlots.length > 0 && (
                <p className="text-[var(--jr-red)]">
                  Faltan equipos para:{" "}
                  {pairingLegend.missingSlots.map((n) => `#${n}`).join(", ")}
                </p>
              )}
            </div>
          </div>
        )}

        {(["team1_id", "team2_id"] as const).map((field, i) => {
          const fromCross = form.phase === "llave" && !isCupSemi;
          const placeholder =
            form.phase === "zona"
              ? form.zone_id
                ? "Elegí un equipo de la zona"
                : "Elegí zona primero"
              : fromCross
                ? `${form.cup_slot === "final" ? "Ganador" : "Perdedor"} Semifinal ${i + 1}`
                : "Elegí un clasificado";
          return (
            <div key={field}>
              <label className="label">Equipo {i + 1}</label>
              <select
                name={field}
                className="input"
                value={fromCross ? "" : form[field]}
                disabled={
                  fromCross || (form.phase === "zona" && !form.zone_id)
                }
                onChange={(e) =>
                  setForm({ ...form, [field]: e.target.value })
                }
              >
                <option value="">{placeholder}</option>
                {form.phase === "zona"
                  ? teamsInZone.map((t) => (
                      <option key={t.id} value={t.id}>
                        #{t.seed} {t.name}
                      </option>
                    ))
                  : cupTeamSides.map((s) => (
                      <option key={s.team_id} value={s.team_id ?? ""}>
                        {sideOptionLabel(s)}
                      </option>
                    ))}
              </select>
            </div>
          );
        })}

        {form.phase === "zona" ? (
          <div>
            <label className="label">Etiqueta</label>
            <input
              name="label"
              className="input"
              placeholder="1 vs 4, Gan vs Gan…"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
            />
          </div>
        ) : (
          <input type="hidden" name="label" value={form.label} />
        )}

        {form.phase === "zona" && selectedZone?.slot_count === 4 && (
          <div className="md:col-span-3 rounded-xl border border-dashed border-[var(--line)] p-4">
            <p className="mb-1 text-sm font-semibold text-[var(--ink)]">
              Cruce de zona (después de 1vs4 y 2vs3)
            </p>
            <p className="mb-3 text-xs text-[var(--muted)]">
              En zonas de 4: ganador vs ganador y perdedor vs perdedor. Solo
              aparecen los partidos de primera ronda (1vs4 y 2vs3). Los equipos
              quedan por definir hasta que haya resultado; después se completan
              solos.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="label">Tipo de cruce</label>
                <select
                  name="cross_rule"
                  className="input"
                  value={form.cross_rule}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      cross_rule: e.target.value,
                      label:
                        e.target.value === "ganadores"
                          ? "Gan vs Gan"
                          : e.target.value === "perdedores"
                            ? "Perd vs Perd"
                            : form.label,
                    })
                  }
                >
                  <option value="">Sin cruce (partido directo)</option>
                  <option value="ganadores">Ganador vs Ganador</option>
                  <option value="perdedores">Perdedor vs Perdedor</option>
                </select>
              </div>
              <div>
                <label className="label">Partido fuente A</label>
                <select
                  name="source_match_a_id"
                  className="input"
                  value={form.source_match_a_id}
                  onChange={(e) =>
                    setForm({ ...form, source_match_a_id: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {sourceMatchOptions
                    .filter((m) => m.id !== form.source_match_b_id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatMatchOption(m)}
                      </option>
                    ))}
                </select>
                {sourceMatchOptions.length === 0 && (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {form.cross_rule
                      ? "Creá antes los partidos de 1ª ronda (1vs4 y 2vs3) en esta zona."
                      : `No hay partidos de ${form.category} · ${form.branch}${
                          form.zone_id ? " en esta zona" : ""
                        }.`}
                  </p>
                )}
              </div>
              <div>
                <label className="label">Partido fuente B</label>
                <select
                  name="source_match_b_id"
                  className="input"
                  value={form.source_match_b_id}
                  onChange={(e) =>
                    setForm({ ...form, source_match_b_id: e.target.value })
                  }
                >
                  <option value="">—</option>
                  {sourceMatchOptions
                    .filter((m) => m.id !== form.source_match_a_id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatMatchOption(m)}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {form.phase === "zona" && selectedZone?.slot_count !== 4 && (
          <>
            <input type="hidden" name="cross_rule" value="" />
            <input type="hidden" name="source_match_a_id" value="" />
            <input type="hidden" name="source_match_b_id" value="" />
          </>
        )}

        {form.phase === "llave" && isCupSemi && (
          <>
            <input type="hidden" name="source_match_a_id" value="" />
            <input type="hidden" name="source_match_b_id" value="" />
          </>
        )}

        {form.phase === "llave" && !isCupSemi && (
          <div className="md:col-span-3 rounded-xl border border-dashed border-[var(--line)] p-4">
            <p className="mb-1 text-sm font-semibold text-[var(--ink)]">
              {form.cup_slot === "final"
                ? "Ganador Semifinal 1 vs Ganador Semifinal 2"
                : "Perdedor Semifinal 1 vs Perdedor Semifinal 2"}
            </p>
            <p className="mb-3 text-xs text-[var(--muted)]">
              Solo aparecen las semifinales de la {CUP_LABELS[form.cup]} en{" "}
              {form.category} · {form.branch}. Los equipos se completan solos
              cuando se cargan los resultados.
            </p>
            {sourceMatchOptions.length === 0 ? (
              <p className="text-sm text-[var(--warn)]">
                Creá antes las dos semifinales de esta copa.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    ["source_match_a_id", "Semifinal 1"],
                    ["source_match_b_id", "Semifinal 2"],
                  ] as const
                ).map(([field, text]) => (
                  <div key={field}>
                    <label className="label">{text}</label>
                    <select
                      name={field}
                      className="input"
                      value={form[field]}
                      required
                      onChange={(e) =>
                        setForm({ ...form, [field]: e.target.value })
                      }
                    >
                      <option value="">—</option>
                      {sourceMatchOptions.map((m) => (
                        <option key={m.id} value={m.id}>
                          {formatMatchOption(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {crossPreview && (
          <div className="md:col-span-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-sm">
            <p className="text-xs font-medium text-[var(--muted)]">
              {crossPreview.rule === "ganadores"
                ? "Equipos según ganadores"
                : "Equipos según perdedores"}
            </p>
            <p className="mt-1 font-semibold text-[var(--ink)]">
              {crossPreview.label1}{" "}
              <span className="font-normal text-[var(--muted)]">vs</span>{" "}
              {crossPreview.label2}
            </p>
            {crossPreview.waiting ? (
              <p className="mt-1 text-xs text-[var(--warn)]">
                Falta resultado en algún partido fuente. Se completa solo cuando
                estén cargados.
              </p>
            ) : (
              <p className="mt-1 text-xs text-[var(--ok)]">
                Equipo 1 y Equipo 2 se completaron automáticamente.
              </p>
            )}
          </div>
        )}

        <div className="md:col-span-3">
          <label className="label">Observaciones</label>
          <input
            name="notes"
            className="input"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        {previewConflicts.length > 0 && (
          <div className="md:col-span-3 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-sm text-[var(--danger)]">
            <p className="font-semibold">Conflictos de programación</p>
            <ul className="mt-1 list-disc pl-5">
              {previewConflicts.map((c, i) => (
                <li key={`${c.otherMatchId}-${i}`}>{c.message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="md:col-span-3">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending
              ? "Guardando…"
              : editing
                ? "Actualizar partido"
                : "Crear partido"}
          </button>
        </div>
      </form>
      )}

      <section className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-[var(--court)]">
              Bloques de horario
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Arranca desde las 12:20 y avanza de a bloques. Filtrá libres u
              ocupados; en los libres tenés atajo a nuevo partido.
            </p>
          </div>
          <div
            className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1"
            role="group"
            aria-label="Filtrar bloques"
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

        {daySlotOptions.length > 1 && (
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Día</label>
            <input
              type="date"
              className="input"
              min={today}
              value={effectiveSlotDate}
              onChange={(e) => {
                const next = e.target.value;
                setSlotDate(next < today ? today : next);
              }}
            />
          </div>
          <div>
            <label className="label">Desde (referencia)</label>
            <input
              type="time"
              className="input"
              value={slotDayStart}
              onChange={(e) => setSlotDayStart(e.target.value)}
            />
            <p className="mt-1 text-xs text-[var(--muted)]">
              Por defecto 12:20
            </p>
          </div>
          <div>
            <label className="label">Hasta</label>
            <input
              type="time"
              className="input"
              value={slotDayEnd}
              onChange={(e) => setSlotDayEnd(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Duración del bloque (min)</label>
            <input
              type="number"
              min={10}
              max={180}
              step={5}
              className="input"
              value={slotDuration}
              onChange={(e) => setSlotDuration(e.target.value)}
            />
          </div>
        </div>

        {daySlots.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            Ajustá desde / hasta para generar bloques de {slotDuration || "40"}{" "}
            min.
          </p>
        ) : visibleSlots.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No hay bloques{" "}
            {slotFilter === "libres"
              ? "libres"
              : slotFilter === "ocupados"
                ? "ocupados"
                : ""}{" "}
            en esta franja.
          </p>
        ) : (
          <>
            <p className="text-xs text-[var(--muted)]">
              {formatShortDate(effectiveSlotDate)} desde {slotDayStart} ·{" "}
              {freeSlotCount} libre{freeSlotCount === 1 ? "" : "s"} ·{" "}
              {busySlotCount} ocupado
              {busySlotCount === 1 ? "" : "s"}
              {slotFilter !== "todos"
                ? ` · mostrando ${slotFilter}`
                : ""}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleSlots.map((slot) => {
                if (slot.free) {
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
                      <button
                        type="button"
                        className="btn-primary mt-3 w-full text-xs"
                        onClick={() =>
                          openNewForm({
                            match_date: effectiveSlotDate,
                            start_time: slot.start,
                            duration_minutes: String(
                              Number(slotDuration) || 40
                            ),
                          })
                        }
                      >
                        Nuevo partido
                      </button>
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
                    {slot.matches.length > 1 && (
                      <p className="mt-0.5 text-xs text-[var(--warn)]">
                        +{slot.matches.length - 1} más en este horario
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <PendingCrossesPanel
        matches={matches}
        teams={teams}
        zones={zones}
        pairs={pairs}
      />

      <div className="space-y-8">
        {matches.length === 0 && (
          <p className="panel p-5 text-sm text-[var(--muted)]">
            No hay partidos todavía.
          </p>
        )}

        {live.length > 0 && (
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 font-display text-2xl text-[var(--ok)]">
              <span className="live-dot" aria-hidden />
              En juego
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({live.length})
              </span>
            </h3>
            <div className="space-y-2">{live.map(renderMatchRow)}</div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className="space-y-4">
            <h3 className="font-display text-2xl text-[var(--court)]">
              Próximos{" "}
              <span className="text-base font-sans font-medium text-[var(--muted)]">
                ({upcoming.length})
              </span>
            </h3>
            {upcomingByDate.map(([date, list]) => (
              <div key={date} className="space-y-2">
                <h4 className="text-sm font-semibold tracking-wide text-[var(--muted)] first-letter:uppercase">
                  {formatDate(date)}
                </h4>
                {list.map(renderMatchRow)}
              </div>
            ))}
          </section>
        )}

        {finished.length > 0 && (
          <section className="space-y-3">
            <button
              type="button"
              className="group flex w-full items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-left shadow-sm transition duration-150 hover:-translate-y-0.5 hover:border-[var(--jr-blue)] hover:bg-[var(--jr-blue-soft)] hover:shadow-md active:translate-y-0"
              onClick={() => setFinishedOpen((open) => !open)}
              aria-expanded={finishedOpen}
            >
              <span className="font-display text-2xl text-[var(--court)]">
                Finalizados{" "}
                <span className="text-base font-sans font-medium text-[var(--muted)]">
                  ({finished.length})
                </span>
              </span>
              <span className="text-sm font-medium text-[var(--jr-blue)] transition group-hover:underline underline-offset-2">
                {finishedOpen ? "Ocultar" : "Ver"}
              </span>
            </button>

            {finishedOpen &&
              finishedByDate.map(([date, list]) => (
                <div key={date} className="space-y-2">
                  <h4 className="text-sm font-semibold tracking-wide text-[var(--muted)] first-letter:uppercase">
                    {formatDate(date)}
                  </h4>
                  {list.map(renderMatchRow)}
                </div>
              ))}
          </section>
        )}
      </div>
    </div>
  );
}
