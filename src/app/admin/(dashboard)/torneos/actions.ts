"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { parsearTablaPosiciones } from "@/lib/importarTabla";
import { createClient } from "@/lib/supabase/server";

function readFields(formData: FormData) {
  return {
    nombre: String(formData.get("nombre") ?? "").trim(),
    fecha_inicio: String(formData.get("fecha_inicio") ?? "") || null,
    fecha_fin: String(formData.get("fecha_fin") ?? "") || null,
    activo: formData.get("activo") === "on",
  };
}

/** Solo un torneo puede estar activo. Se llama despues de guardar, asi un error no deja a todos inactivos. */
async function desactivarOtros(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { error } = await supabase.from("torneos").update({ activo: false }).eq("activo", true).neq("id", id);
  return error;
}

export async function createTorneo(formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  if (!fields.nombre) redirect(conAviso("/admin/torneos", "torneo-error"));

  const { data, error } = await supabase.from("torneos").insert(fields).select("id").single();
  const fallo = error ?? (fields.activo ? await desactivarOtros(supabase, data.id) : null);

  revalidatePath("/", "layout");
  redirect(conAviso("/admin/torneos", fallo ? "torneo-error" : "torneo-creado"));
}

export async function updateTorneo(id: string, formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  const ruta = `/admin/torneos/${id}`;
  if (!fields.nombre) redirect(conAviso(ruta, "guardado-error"));

  const { data, error } = await supabase.from("torneos").update(fields).eq("id", id).select("id");
  if (error || data.length === 0) redirect(conAviso(ruta, "guardado-error"));
  if (fields.activo && (await desactivarOtros(supabase, id))) redirect(conAviso(ruta, "guardado-error"));

  revalidatePath("/", "layout");
  redirect(conAviso(ruta, "guardado"));
}

/** Reemplaza la tabla de un torneo terminado por la pegada desde Excel. */
export async function guardarTabla(torneoId: string, formData: FormData) {
  const ruta = `/admin/torneos/${torneoId}`;
  const filas = parsearTablaPosiciones(String(formData.get("tabla") ?? ""));
  if (!filas) redirect(conAviso(ruta, "tabla-error"));

  const supabase = await createClient();
  const { data: anteriores } = await supabase.from("tabla_posiciones").select("id").eq("torneo_id", torneoId);
  const { error } = await supabase
    .from("tabla_posiciones")
    .insert(filas.map((f) => ({ ...f, torneo_id: torneoId })));
  if (error) redirect(conAviso(ruta, "tabla-error"));

  const ids = (anteriores ?? []).map((a) => a.id);
  if (ids.length > 0) await supabase.from("tabla_posiciones").delete().in("id", ids);

  revalidatePath("/", "layout");
  redirect(conAviso(ruta, "tabla-guardada"));
}

export async function deleteTorneo(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("torneos").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/torneos", error ? "eliminado-error" : "eliminado"));
}
