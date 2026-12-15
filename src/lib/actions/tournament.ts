"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { BRACKET_STAGES } from "@/lib/types";

const schema = z.object({
  name: z.string().min(2).max(80),
  bracket_start: z.enum(BRACKET_STAGES),
});

export async function updateTournamentAction(formData: FormData) {
  try {
    const parsed = schema.safeParse({
      name: formData.get("name"),
      bracket_start: formData.get("bracket_start"),
    });
    if (!parsed.success) {
      return { error: "Datos de torneo inválidos" };
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("tournament_config")
      .update(parsed.data)
      .eq("id", 1);

    if (error) return { error: error.message };

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/partidos");
    revalidatePath("/admin/configuracion");
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudo guardar el torneo",
    };
  }
}
