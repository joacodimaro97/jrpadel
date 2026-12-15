"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const scoringSchema = z.object({
  points_win: z.coerce.number().min(0).max(100),
  points_loss: z.coerce.number().min(0).max(100),
  points_per_game: z.coerce.number().min(0).max(100),
});

export async function updateScoringAction(formData: FormData) {
  try {
    const parsed = scoringSchema.safeParse({
      points_win: formData.get("points_win"),
      points_loss: formData.get("points_loss"),
      points_per_game: formData.get("points_per_game"),
    });

    if (!parsed.success) {
      return { error: "Valores de puntuación inválidos" };
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("scoring_config")
      .update(parsed.data)
      .eq("id", 1);

    if (error) return { error: error.message };

    revalidatePath("/");
    revalidatePath("/posiciones");
    revalidatePath("/admin/configuracion");
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudieron guardar las reglas",
    };
  }
}
