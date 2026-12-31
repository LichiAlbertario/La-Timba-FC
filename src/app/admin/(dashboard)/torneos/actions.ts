"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { parsearTablaPosiciones } from "@/lib/importarTabla";
import { RONDAS } from "@/lib/llaves";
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

  const resultado_final = String(formData.get("resultado_final") ?? "").trim() || null;
  const { data, error } = await supabase
    .from("torneos")
    .update({ ...fields, resultado_final })
    .eq("id", id)
    .select("id");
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

/** Guarda un cruce de las llaves. Si ya habia uno en esa ronda y lugar, lo reemplaza. */
export async function guardarCruce(torneoId: string, formData: FormData) {
  const ruta = `/admin/torneos/${torneoId}`;
  const texto = (campo: string) => String(formData.get(campo) ?? "").trim() || null;
  const numero = (campo: string) => (texto(campo) === null ? null : Number(texto(campo)));

  const ronda = RONDAS.find((r) => r.clave === texto("ronda"));
  const lugar = Number(texto("lugar"));
  const cruce = {
    equipo_a: texto("equipo_a"),
    equipo_b: texto("equipo_b"),
    goles_a: numero("goles_a"),
    goles_b: numero("goles_b"),
    penales_a: numero("penales_a"),
    penales_b: numero("penales_b"),
    ganador: ["a", "b"].find((lado) => lado === texto("ganador")) ?? null,
  };
  const { goles_a, goles_b, penales_a, penales_b } = cruce;
  const numeros = [goles_a, goles_b, penales_a, penales_b].filter((n) => n !== null);
  const conPenales = penales_a !== null || penales_b !== null;

  const valido =
    ronda &&
    Number.isInteger(lugar) &&
    lugar >= 1 &&
    lugar <= ronda.cruces &&
    (cruce.equipo_a || cruce.equipo_b) &&
    numeros.every((n) => Number.isInteger(n) && n >= 0) &&
    (goles_a === null) === (goles_b === null) &&
    (!conPenales || (goles_a !== null && goles_a === goles_b && penales_a !== null && penales_b !== null && penales_a !== penales_b));
  if (!valido) redirect(conAviso(ruta, "cruce-error"));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("llaves")
    .upsert({ torneo_id: torneoId, ronda: ronda.clave, lugar, ...cruce }, { onConflict: "torneo_id,ronda,lugar" })
    .select("id");
  revalidatePath("/", "layout");
  redirect(conAviso(ruta, error || data.length === 0 ? "guardado-error" : "cruce-guardado"));
}

export async function eliminarCruce(torneoId: string, id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("llaves").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso(`/admin/torneos/${torneoId}`, error ? "eliminado-error" : "eliminado"));
}

/** Guarda un premio del torneo. Si ese premio ya estaba, cambia el jugador. */
export async function guardarPremio(torneoId: string, formData: FormData) {
  const ruta = `/admin/torneos/${torneoId}`;
  const premio = String(formData.get("premio") ?? "").trim();
  const jugador_id = String(formData.get("jugador_id") ?? "");
  if (!premio || !jugador_id) redirect(conAviso(ruta, "premio-error"));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("premios")
    .upsert({ torneo_id: torneoId, premio, jugador_id }, { onConflict: "torneo_id,premio" })
    .select("id");
  revalidatePath("/", "layout");
  redirect(conAviso(ruta, error || data.length === 0 ? "guardado-error" : "premio-guardado"));
}

export async function eliminarPremio(torneoId: string, id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("premios").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso(`/admin/torneos/${torneoId}`, error ? "eliminado-error" : "eliminado"));
}

export async function deleteTorneo(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("torneos").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/torneos", error ? "eliminado-error" : "eliminado"));
}
