"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { createClient } from "@/lib/supabase/server";
import { subirImagenAClub } from "@/lib/storage";

function readFields(formData: FormData) {
  return {
    nombre: String(formData.get("nombre") ?? "").trim(),
    apellido: String(formData.get("apellido") ?? "").trim(),
    apodo: String(formData.get("apodo") ?? "").trim() || null,
    numero: formData.get("numero") ? Number(formData.get("numero")) : null,
    posicion: String(formData.get("posicion") ?? "").trim() || null,
    activo: formData.get("activo") === "on",
  };
}

export async function createJugador(formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  if (!fields.nombre || !fields.apellido) redirect(conAviso("/admin/jugadores", "jugador-error"));

  const foto_url = await subirImagenAClub(supabase, formData.get("foto"), "jugadores").catch(() => false as const);
  if (foto_url === false) redirect(conAviso("/admin/jugadores", "jugador-error"));

  const { error } = await supabase.from("jugadores").insert({ ...fields, foto_url });
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/jugadores", error ? "jugador-error" : "jugador-creado"));
}

export async function updateJugador(id: string, formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  const ruta = `/admin/jugadores/${id}`;
  if (!fields.nombre || !fields.apellido) redirect(conAviso(ruta, "guardado-error"));

  const nuevaFoto = await subirImagenAClub(supabase, formData.get("foto"), "jugadores").catch(() => false as const);
  if (nuevaFoto === false) redirect(conAviso(ruta, "guardado-error"));

  const update: Record<string, unknown> = { ...fields };
  if (nuevaFoto) update.foto_url = nuevaFoto;

  const { data, error } = await supabase.from("jugadores").update(update).eq("id", id).select("id");
  if (error || data.length === 0) redirect(conAviso(ruta, "guardado-error"));
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/jugadores", "guardado"));
}

export async function deleteJugador(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("jugadores").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/jugadores", error ? "eliminado-error" : "eliminado"));
}
