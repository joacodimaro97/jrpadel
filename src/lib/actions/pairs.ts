"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { BRANCHES, CATEGORIES } from "@/lib/types";

const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Equipo inválido"
  );

const pairSchema = z.object({
  team_id: uuidLike,
  category: z.enum(CATEGORIES),
  branch: z.enum(BRANCHES),
  player1_name: z.string().trim().min(2, "Nombre 1 demasiado corto").max(80),
  player2_name: z.string().trim().min(2, "Nombre 2 demasiado corto").max(80),
});

function revalidatePairs() {
  revalidatePath("/");
  revalidatePath("/partidos");
  revalidatePath("/admin/equipos");
  revalidatePath("/admin/partidos");
  revalidatePath("/admin/resultados");
}

export async function upsertPairAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "").trim();
    const parsed = pairSchema.safeParse({
      team_id: formData.get("team_id"),
      category: formData.get("category"),
      branch: formData.get("branch"),
      player1_name: formData.get("player1_name"),
      player2_name: formData.get("player2_name"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
    }

    const { supabase } = await requireAdmin();

    if (id) {
      const { error } = await supabase
        .from("team_pairs")
        .update(parsed.data)
        .eq("id", id);
      if (error) {
        if (error.code === "23505") {
          return {
            error: "Ya existe una pareja para ese equipo, categoría y rama",
          };
        }
        return { error: error.message };
      }
    } else {
      const { error } = await supabase.from("team_pairs").insert(parsed.data);
      if (error) {
        if (error.code === "23505") {
          return {
            error: "Ya existe una pareja para ese equipo, categoría y rama",
          };
        }
        return { error: error.message };
      }
    }

    revalidatePairs();
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudo guardar la pareja",
    };
  }
}

export async function deletePairAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    if (!id) return { error: "ID inválido" };

    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("team_pairs").delete().eq("id", id);
    if (error) return { error: error.message };

    revalidatePairs();
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudo eliminar la pareja",
    };
  }
}
