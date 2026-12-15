"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { findScheduleConflicts } from "@/lib/conflicts";
import {
  CATEGORIES,
  BRANCHES,
  CROSS_RULES,
  MATCH_PHASES,
  BRACKET_STAGES,
  type Match,
} from "@/lib/types";

const emptyToNull = (v: unknown) => {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" || s === "undefined" || s === "null" ? null : s;
};

// Acepta UUID “forma” (incluye seeds tipo 11111111-1111-...), no solo RFC estricto
const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "ID inválido"
  );

const optionalUuid = z.preprocess(
  emptyToNull,
  z.union([uuidLike, z.null()])
);

const optionalText = z.preprocess(emptyToNull, z.union([z.string().max(500), z.null()]));

const optionalCrossRule = z.preprocess(
  emptyToNull,
  z.union([z.enum(CROSS_RULES), z.null()])
);

const optionalBracketStage = z.preprocess(
  emptyToNull,
  z.union([z.enum(BRACKET_STAGES), z.null()])
);

const matchSchema = z.object({
  match_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida"),
  start_time: z.string().regex(/^\d{2}:\d{2}/, "Horario inválido"),
  duration_minutes: z.coerce.number().int().min(10).max(180),
  category: z.enum(CATEGORIES),
  branch: z.enum(BRANCHES),
  phase: z.enum(MATCH_PHASES),
  bracket_stage: optionalBracketStage,
  is_bye: z.preprocess((v) => v === true || v === "true" || v === "1" || v === "on", z.boolean()),
  team1_id: optionalUuid,
  team2_id: optionalUuid,
  zone_id: optionalUuid,
  label: optionalText,
  source_match_a_id: optionalUuid,
  source_match_b_id: optionalUuid,
  cross_rule: optionalCrossRule,
  notes: optionalText,
});

function parseMatchForm(formData: FormData) {
  return matchSchema.safeParse({
    match_date: formData.get("match_date"),
    start_time: String(formData.get("start_time") ?? "").slice(0, 5),
    duration_minutes: formData.get("duration_minutes"),
    category: formData.get("category"),
    branch: formData.get("branch"),
    phase: formData.get("phase") || "zona",
    bracket_stage: emptyToNull(formData.get("bracket_stage")),
    is_bye: formData.get("is_bye"),
    team1_id: emptyToNull(formData.get("team1_id")),
    team2_id: emptyToNull(formData.get("team2_id")),
    zone_id: emptyToNull(formData.get("zone_id")),
    label: emptyToNull(formData.get("label")),
    source_match_a_id: emptyToNull(formData.get("source_match_a_id")),
    source_match_b_id: emptyToNull(formData.get("source_match_b_id")),
    cross_rule: emptyToNull(formData.get("cross_rule")),
    notes: emptyToNull(formData.get("notes")),
  });
}

function buildMatchPayload(data: z.infer<typeof matchSchema>, start_time: string) {
  const isBye = Boolean(data.is_bye) || (Boolean(data.team1_id) !== Boolean(data.team2_id) && data.phase === "llave" && !data.team2_id);
  return {
    match_date: data.match_date,
    start_time,
    duration_minutes: data.duration_minutes,
    category: data.category,
    branch: data.branch,
    phase: data.phase,
    bracket_stage: data.phase === "llave" ? data.bracket_stage : null,
    is_bye: isBye,
    team1_id: data.team1_id,
    team2_id: isBye ? null : data.team2_id,
    zone_id: data.phase === "zona" ? data.zone_id : data.zone_id,
    label: data.label,
    source_match_a_id: data.source_match_a_id,
    source_match_b_id: data.source_match_b_id,
    cross_rule: data.cross_rule,
    notes: data.notes,
    ...(isBye
      ? {
          winner_id: data.team1_id,
          games_team1: null,
          games_team2: null,
        }
      : {}),
  };
}

function revalidateMatchPaths() {
  revalidatePath("/");
  revalidatePath("/partidos");
  revalidatePath("/resultados");
  revalidatePath("/posiciones");
  revalidatePath("/admin");
  revalidatePath("/admin/partidos");
  revalidatePath("/admin/resultados");
}

async function assertNoConflicts(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  candidate: {
    id: string;
    match_date: string;
    start_time: string;
    duration_minutes: number;
    team1_id: string | null;
    team2_id: string | null;
  }
) {
  const { data, error } = await supabase
    .from("matches")
    .select("id, match_date, start_time, duration_minutes, team1_id, team2_id")
    .eq("match_date", candidate.match_date);

  if (error) throw new Error(error.message);

  const conflicts = findScheduleConflicts(candidate, data ?? []);
  if (conflicts.length > 0) {
    return conflicts.map((c) => c.message);
  }
  return [];
}

function loserId(match: Pick<Match, "team1_id" | "team2_id" | "winner_id">) {
  if (!match.winner_id) return null;
  if (match.winner_id === match.team1_id) return match.team2_id;
  if (match.winner_id === match.team2_id) return match.team1_id;
  return null;
}

/** Actualiza equipos de partidos dependientes (cruce de zona o llave) */
export async function propagateCrosses(matchId: string) {
  const { supabase } = await requireAdmin();

  const { data: dependents, error } = await supabase
    .from("matches")
    .select("*")
    .or(`source_match_a_id.eq.${matchId},source_match_b_id.eq.${matchId}`);

  if (error) throw new Error(error.message);
  if (!dependents?.length) return;

  for (const dep of dependents) {
    if (!dep.cross_rule || !dep.source_match_a_id || !dep.source_match_b_id) continue;

    const { data: sources, error: srcErr } = await supabase
      .from("matches")
      .select("*")
      .in("id", [dep.source_match_a_id, dep.source_match_b_id]);

    if (srcErr) throw new Error(srcErr.message);

    const a = sources?.find((m) => m.id === dep.source_match_a_id) as Match | undefined;
    const b = sources?.find((m) => m.id === dep.source_match_b_id) as Match | undefined;

    // Esperar a que ambos padres tengan resultado o bye resuelto
    if (!a?.winner_id || !b?.winner_id) continue;

    let team1_id =
      dep.cross_rule === "ganadores" ? a.winner_id : loserId(a);
    let team2_id =
      dep.cross_rule === "ganadores" ? b.winner_id : loserId(b);

    // Si un padre fue bye / sin perdedor, el cruce de perdedores deja un hueco → bye
    const onlyOne = Boolean(team1_id) !== Boolean(team2_id);
    const both = Boolean(team1_id) && Boolean(team2_id);

    if (!both && !onlyOne) continue;

    if (onlyOne) {
      const alone = team1_id ?? team2_id;
      const { error: updErr } = await supabase
        .from("matches")
        .update({
          team1_id: alone,
          team2_id: null,
          is_bye: true,
          winner_id: alone,
          games_team1: null,
          games_team2: null,
        })
        .eq("id", dep.id);
      if (updErr) throw new Error(updErr.message);
      continue;
    }

    const teamsChanged =
      dep.team1_id !== team1_id || dep.team2_id !== team2_id;

    const { error: updErr } = await supabase
      .from("matches")
      .update({
        team1_id,
        team2_id,
        is_bye: false,
        ...(teamsChanged
          ? { games_team1: null, games_team2: null, winner_id: null }
          : {}),
      })
      .eq("id", dep.id);

    if (updErr) throw new Error(updErr.message);
  }
}

export async function createMatchAction(formData: FormData) {
  try {
    const parsed = parseMatchForm(formData);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.join(".") || "campo";
      return {
        error: `${issue?.message ?? "Datos inválidos"} (${field})`,
      };
    }

    if (
      parsed.data.team1_id &&
      parsed.data.team2_id &&
      parsed.data.team1_id === parsed.data.team2_id
    ) {
      return { error: "Los equipos deben ser distintos" };
    }

    if (parsed.data.phase === "llave" && !parsed.data.bracket_stage) {
      return { error: "Elegí la etapa de la llave (octavos, cuartos, etc.)" };
    }

    const { supabase } = await requireAdmin();
    const start_time =
      parsed.data.start_time.length === 5
        ? `${parsed.data.start_time}:00`
        : parsed.data.start_time;

    const conflictMessages = await assertNoConflicts(supabase, {
      id: "00000000-0000-0000-0000-000000000000",
      match_date: parsed.data.match_date,
      start_time,
      duration_minutes: parsed.data.duration_minutes,
      team1_id: parsed.data.team1_id,
      team2_id: parsed.data.team2_id,
    });

    if (conflictMessages.length) {
      return { error: conflictMessages.join(". "), conflicts: conflictMessages };
    }

    const payload = buildMatchPayload(parsed.data, start_time);

    const { data, error } = await supabase
      .from("matches")
      .insert(payload)
      .select("id")
      .single();

    if (error) return { error: error.message };

    if (data?.id && payload.cross_rule) {
      if (payload.source_match_a_id) await propagateCrosses(payload.source_match_a_id);
      if (payload.source_match_b_id) await propagateCrosses(payload.source_match_b_id);
    }

    revalidateMatchPaths();
    return { ok: true, id: data?.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al crear partido" };
  }
}

export async function updateMatchAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    if (!id) return { error: "ID inválido" };

    const parsed = parseMatchForm(formData);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.join(".") || "campo";
      return {
        error: `${issue?.message ?? "Datos inválidos"} (${field})`,
      };
    }

    if (
      parsed.data.team1_id &&
      parsed.data.team2_id &&
      parsed.data.team1_id === parsed.data.team2_id
    ) {
      return { error: "Los equipos deben ser distintos" };
    }

    if (parsed.data.phase === "llave" && !parsed.data.bracket_stage) {
      return { error: "Elegí la etapa de la llave (octavos, cuartos, etc.)" };
    }

    const { supabase } = await requireAdmin();
    const start_time =
      parsed.data.start_time.length === 5
        ? `${parsed.data.start_time}:00`
        : parsed.data.start_time;

    const conflictMessages = await assertNoConflicts(supabase, {
      id,
      match_date: parsed.data.match_date,
      start_time,
      duration_minutes: parsed.data.duration_minutes,
      team1_id: parsed.data.team1_id,
      team2_id: parsed.data.team2_id,
    });

    if (conflictMessages.length) {
      return { error: conflictMessages.join(". "), conflicts: conflictMessages };
    }

    const { error } = await supabase
      .from("matches")
      .update(buildMatchPayload(parsed.data, start_time))
      .eq("id", id);

    if (error) return { error: error.message };

    if (parsed.data.source_match_a_id) await propagateCrosses(parsed.data.source_match_a_id);
    if (parsed.data.source_match_b_id) await propagateCrosses(parsed.data.source_match_b_id);

    revalidateMatchPaths();
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al actualizar partido" };
  }
}

export async function deleteMatchAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    if (!id) return { error: "ID inválido" };

    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("matches").delete().eq("id", id);
    if (error) {
      return {
        error:
          error.code === "23503"
            ? "No se puede eliminar: hay partidos de segunda ronda que dependen de este"
            : error.message,
      };
    }

    revalidateMatchPaths();
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al eliminar" };
  }
}

export async function setMatchLiveAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    const is_live = formData.get("is_live") === "1" || formData.get("is_live") === "true";
    if (!id) return { error: "ID inválido" };

    const { supabase } = await requireAdmin();

    const { data: match, error: fetchErr } = await supabase
      .from("matches")
      .select("id, is_bye, games_team1, games_team2, team1_id, team2_id")
      .eq("id", id)
      .single();

    if (fetchErr) return { error: fetchErr.message };
    if (match.is_bye) return { error: "Un BYE no puede marcarse en juego" };
    if (match.games_team1 != null && match.games_team2 != null) {
      return { error: "El partido ya está finalizado" };
    }
    if (is_live && (!match.team1_id || !match.team2_id)) {
      return { error: "Definí ambos equipos antes de marcarlo en juego" };
    }

    const { error } = await supabase
      .from("matches")
      .update({ is_live })
      .eq("id", id);

    if (error) return { error: error.message };

    revalidateMatchPaths();
    return {
      ok: true,
      message: is_live ? "Partido en juego" : "Ya no está en juego",
    };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Error al actualizar estado",
    };
  }
}

export async function saveResultAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    const clear = formData.get("clear") === "1";

    if (!id) return { error: "ID inválido" };

    const { supabase } = await requireAdmin();

    if (clear) {
      const { error } = await supabase
        .from("matches")
        .update({
          games_team1: null,
          games_team2: null,
          winner_id: null,
          is_live: false,
        })
        .eq("id", id);
      if (error) return { error: error.message };
      await propagateCrosses(id);
      revalidateMatchPaths();
      return { ok: true };
    }

    const games_team1 = Number(formData.get("games_team1"));
    const games_team2 = Number(formData.get("games_team2"));

    if (
      !Number.isInteger(games_team1) ||
      !Number.isInteger(games_team2) ||
      games_team1 < 0 ||
      games_team2 < 0
    ) {
      return { error: "Los games deben ser números enteros ≥ 0" };
    }

    if (games_team1 === games_team2) {
      return { error: "No se permiten empates" };
    }

    const { data: match, error: fetchErr } = await supabase
      .from("matches")
      .select("team1_id, team2_id")
      .eq("id", id)
      .single();

    if (fetchErr) return { error: fetchErr.message };
    if (!match.team1_id || !match.team2_id) {
      return { error: "El partido aún no tiene ambos equipos definidos" };
    }

    const { error } = await supabase
      .from("matches")
      .update({ games_team1, games_team2, is_live: false })
      .eq("id", id);

    if (error) return { error: error.message };

    await propagateCrosses(id);
    revalidateMatchPaths();
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al guardar resultado" };
  }
}
