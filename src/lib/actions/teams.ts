"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Zona inválida"
  );

const teamSchema = z.object({
  name: z.string().min(2, "Nombre demasiado corto").max(80),
  zone_id: uuidLike,
  seed: z.coerce.number().int().min(1).max(4),
});

function revalidateTeams() {
  revalidatePath("/");
  revalidatePath("/admin/equipos");
  revalidatePath("/admin/partidos");
  revalidatePath("/posiciones");
}

export async function createTeamAction(formData: FormData) {
  try {
    const parsed = teamSchema.safeParse({
      name: formData.get("name"),
      zone_id: formData.get("zone_id"),
      seed: formData.get("seed"),
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("teams").insert(parsed.data);
    if (error) {
      if (error.code === "23505") {
        return { error: "Ese número (#) ya está usado en la zona" };
      }
      return { error: error.message };
    }

    revalidateTeams();
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al crear equipo" };
  }
}

export async function updateTeamAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    const parsed = teamSchema.safeParse({
      name: formData.get("name"),
      zone_id: formData.get("zone_id"),
      seed: formData.get("seed"),
    });
    if (!id || !parsed.success) {
      return {
        error: parsed.success
          ? "ID inválido"
          : parsed.error.issues[0]?.message,
      };
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("teams")
      .update(parsed.data)
      .eq("id", id);
    if (error) {
      if (error.code === "23505") {
        return { error: "Ese número (#) ya está usado en la zona" };
      }
      return { error: error.message };
    }

    revalidateTeams();
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Error al actualizar equipo",
    };
  }
}

export async function deleteTeamAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    if (!id) return { error: "ID inválido" };

    const { supabase } = await requireAdmin();
    const { error } = await supabase.from("teams").delete().eq("id", id);
    if (error) {
      return {
        error:
          error.code === "23503"
            ? "No se puede eliminar: el equipo tiene partidos asociados"
            : error.message,
      };
    }

    revalidateTeams();
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error al eliminar" };
  }
}
