"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso, type CodigoAviso } from "@/lib/avisos";
import { modalidadDe, slotsDeEsquema } from "@/lib/formacion";
import { createClient } from "@/lib/supabase/server";

type FilaTitular = { formacion_id: string; jugador_id: string; posicion_slot: string; titular: true };

function volver(partidoId: string, codigo: CodigoAviso): never {
  revalidatePath("/", "layout");
  redirect(conAviso(`/admin/partidos/${partidoId}/formacion`, codigo));
}

function leerEsquema(formData: FormData): string | null {
  const esquema = String(formData.get("esquema") ?? "").replace(/\s/g, "");
  return /^[1-9](-[1-9])+$/.test(esquema) && modalidadDe(esquema) ? esquema : null;
}

export async function crearFormacion(partidoId: string, formData: FormData) {
  const esquema = leerEsquema(formData);
  if (!esquema) volver(partidoId, "formacion-esquema");

  const supabase = await createClient();
  const { error } = await supabase.from("formaciones").insert({ partido_id: partidoId, esquema });
  volver(partidoId, error ? "formacion-error" : "guardado");
}

export async function actualizarEsquema(formacionId: string, partidoId: string, formData: FormData) {
  const esquema = leerEsquema(formData);
  if (!esquema) volver(partidoId, "formacion-esquema");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("formaciones")
    .update({ esquema })
    .eq("id", formacionId)
    .select("id");
  volver(partidoId, error || data.length === 0 ? "formacion-error" : "guardado");
}

export async function eliminarFormacion(formacionId: string, partidoId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("formaciones").delete().eq("id", formacionId);
  volver(partidoId, error ? "eliminado-error" : "eliminado");
}

/** Reemplaza los titulares. Si falla la carga de los nuevos, vuelve a poner los que estaban. */
async function reemplazarTitulares(formacionId: string, filas: FilaTitular[]): Promise<boolean> {
  const supabase = await createClient();
  const { data: anteriores, error } = await supabase
    .from("formacion_jugadores")
    .delete()
    .eq("formacion_id", formacionId)
    .eq("titular", true)
    .select("*");
  if (error) return false;
  if (filas.length === 0) return true;

  const { error: errorInsert } = await supabase.from("formacion_jugadores").insert(filas);
  if (errorInsert && anteriores.length > 0) {
    await supabase.from("formacion_jugadores").insert(anteriores);
  }
  return !errorInsert;
}

export async function guardarTitulares(
  formacionId: string,
  partidoId: string,
  esquema: string,
  formData: FormData,
) {
  const filas = slotsDeEsquema(esquema)
    .map((s) => ({
      formacion_id: formacionId,
      jugador_id: String(formData.get(`slot_${s.slot}`) ?? ""),
      posicion_slot: s.slot,
      titular: true as const,
    }))
    .filter((f) => f.jugador_id);

  if (new Set(filas.map((f) => f.jugador_id)).size !== filas.length) volver(partidoId, "formacion-repetido");
  if (!(await reemplazarTitulares(formacionId, filas))) volver(partidoId, "formacion-error");

  // Si alguno estaba en el banco, pasa a ser titular: no puede figurar en los dos lados.
  const supabase = await createClient();
  const { error } = await supabase
    .from("formacion_jugadores")
    .delete()
    .eq("formacion_id", formacionId)
    .eq("titular", false)
    .in("jugador_id", filas.map((f) => f.jugador_id));
  volver(partidoId, error ? "formacion-error" : "guardado");
}

/** Da vuelta la formacion: el que esta a la derecha pasa a la izquierda, linea por linea. */
export async function espejarFormacion(formacionId: string, partidoId: string, esquema: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("formacion_jugadores")
    .select("jugador_id, posicion_slot")
    .eq("formacion_id", formacionId)
    .eq("titular", true);
  if (error) volver(partidoId, "formacion-error");

  const slots = slotsDeEsquema(esquema);
  const filas = data.flatMap(({ jugador_id, posicion_slot }) => {
    const slot = slots.find((s) => s.slot === posicion_slot);
    if (!slot) return [];
    const linea = slots.filter((s) => s.linea === slot.linea);
    const opuesto = linea[linea.length - 1 - slot.posicionEnLinea];
    return [{ formacion_id: formacionId, jugador_id, posicion_slot: opuesto.slot, titular: true as const }];
  });
  volver(partidoId, (await reemplazarTitulares(formacionId, filas)) ? "guardado" : "formacion-error");
}

export async function agregarSuplente(formacionId: string, partidoId: string, formData: FormData) {
  const jugador_id = String(formData.get("jugador_id") ?? "");
  if (!jugador_id) return;

  const supabase = await createClient();
  const { error } = await supabase.from("formacion_jugadores").insert({
    formacion_id: formacionId,
    jugador_id,
    posicion_slot: `SUP-${Date.now()}`,
    titular: false,
  });
  if (error) volver(partidoId, "formacion-error");
  revalidatePath("/", "layout");
}

export async function quitarSuplente(id: string) {
  const supabase = await createClient();
  await supabase.from("formacion_jugadores").delete().eq("id", id);
  revalidatePath("/", "layout");
}
