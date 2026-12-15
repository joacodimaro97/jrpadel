"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { defaultPairings, type ZonePairing } from "@/lib/types";

const pairingSchema = z.object({
  seed_a: z.coerce.number().int().min(1).max(4),
  seed_b: z.coerce.number().int().min(1).max(4),
});

const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "ID de zona inválido"
  );

const zoneSchema = z.object({
  id: uuidLike,
  slot_count: z.coerce.number().refine((n): n is 3 | 4 => n === 3 || n === 4),
  pairings: z.array(pairingSchema).min(1).max(6),
});

function parsePairings(raw: string): ZonePairing[] | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    const result = z.array(pairingSchema).safeParse(parsed);
    if (!result.success) return null;
    return result.data.map((p) => ({
      seed_a: p.seed_a,
      seed_b: p.seed_b,
    }));
  } catch {
    return null;
  }
}

export async function updateZoneAction(formData: FormData) {
  try {
    const pairingsRaw = String(formData.get("pairings") ?? "");
    const pairings = parsePairings(pairingsRaw);
    if (!pairings) {
      return { error: "Cruces inválidos" };
    }

    for (const p of pairings) {
      if (p.seed_a === p.seed_b) {
        return { error: "En un cruce, los números deben ser distintos" };
      }
    }

    const parsed = zoneSchema.safeParse({
      id: formData.get("id"),
      slot_count: formData.get("slot_count"),
      pairings,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
    }

    const { id, slot_count } = parsed.data;
    for (const p of pairings) {
      if (p.seed_a > slot_count || p.seed_b > slot_count) {
        return {
          error: `Los cruces no pueden usar números mayores a ${slot_count}`,
        };
      }
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("zones")
      .update({ slot_count, pairings })
      .eq("id", id);

    if (error) return { error: error.message };

    revalidatePath("/");
    revalidatePath("/admin/equipos");
    revalidatePath("/admin/partidos");
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudo guardar la zona",
    };
  }
}

export async function resetZonePairingsAction(formData: FormData) {
  try {
    const id = String(formData.get("id") ?? "");
    const slot_count = Number(formData.get("slot_count"));
    if (!id || (slot_count !== 3 && slot_count !== 4)) {
      return { error: "Datos inválidos" };
    }

    const { supabase } = await requireAdmin();
    const { error } = await supabase
      .from("zones")
      .update({
        slot_count,
        pairings: defaultPairings(slot_count as 3 | 4),
      })
      .eq("id", id);

    if (error) return { error: error.message };

    revalidatePath("/admin/equipos");
    revalidatePath("/admin/partidos");
    return { ok: true };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "No se pudo resetear",
    };
  }
}
