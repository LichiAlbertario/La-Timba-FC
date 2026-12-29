"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { createClient } from "@/lib/supabase/server";
import { parsearFilasPartidos } from "@/lib/importarPartidos";

export async function createPartido(formData: FormData) {
  const supabase = await createClient();

  const torneo_id = String(formData.get("torneo_id") ?? "") || null;
  const fecha = String(formData.get("fecha") ?? "");
  const hora = String(formData.get("hora") ?? "") || null;
  const rival = String(formData.get("rival") ?? "").trim();
  const condicion = String(formData.get("condicion") ?? "local");

  if (!fecha || !rival) redirect(conAviso("/admin/partidos", "partido-error"));

  const { data, error } = await supabase
    .from("partidos")
    .insert({ torneo_id, fecha, hora, rival, condicion, estado: "programado" })
    .select("id")
    .single();
  if (error) redirect(conAviso("/admin/partidos", "partido-error"));

  revalidatePath("/", "layout");
  redirect(conAviso(`/admin/partidos/${data.id}`, "partido-creado"));
}

export async function importarPartidos(formData: FormData) {
  const torneo_id = String(formData.get("torneo_id") ?? "") || null;
  const texto = String(formData.get("texto") ?? "");

  const filas = parsearFilasPartidos(texto);
  const validas = filas.filter((f) => f.errores.length === 0);

  if (validas.length === 0) {
    redirect(
      `/admin/partidos/importar?error=${encodeURIComponent("No se encontro ninguna fila valida para importar.")}`,
    );
  }

  const registros = validas.map((f) => ({
    torneo_id,
    fecha: f.fecha,
    hora: f.hora,
    rival: f.rival,
    condicion: f.condicion,
    goles_favor: f.golesFavor,
    goles_contra: f.golesContra,
    estado: f.golesFavor !== null ? "jugado" : "programado",
  }));

  const supabase = await createClient();
  const { error } = await supabase.from("partidos").insert(registros);

  if (error) {
    redirect(`/admin/partidos/importar?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect(`/admin/partidos?importados=${validas.length}`);
}

export async function updatePartido(id: string, formData: FormData) {
  const supabase = await createClient();

  const torneo_id = String(formData.get("torneo_id") ?? "") || null;
  const fecha = String(formData.get("fecha") ?? "");
  const hora = String(formData.get("hora") ?? "") || null;
  const rival = String(formData.get("rival") ?? "").trim();
  const condicion = String(formData.get("condicion") ?? "local");
  const estadoElegido = String(formData.get("estado") ?? "programado");
  const golesFavorRaw = formData.get("goles_favor");
  const golesContraRaw = formData.get("goles_contra");

  // Si cargan el resultado y se olvidan de cambiar el estado, el partido pasa a jugado. Si ya
  // tenia resultado guardado, en cambio, volverlo a "programado" es a proposito y se respeta.
  let pasoAJugado = false;
  if (estadoElegido === "programado" && (golesFavorRaw || golesContraRaw)) {
    const { data: previo } = await supabase.from("partidos").select("estado").eq("id", id).maybeSingle();
    pasoAJugado = previo?.estado === "programado";
  }
  const estado = pasoAJugado ? "jugado" : estadoElegido;

  const goles_favor =
    estado === "jugado" && golesFavorRaw !== "" ? Number(golesFavorRaw) : null;
  const goles_contra =
    estado === "jugado" && golesContraRaw !== "" ? Number(golesContraRaw) : null;

  const ruta = `/admin/partidos/${id}`;
  if (!fecha || !rival) redirect(conAviso(ruta, "guardado-error"));

  const penalesRaw = [formData.get("penales_favor"), formData.get("penales_contra")].map((v) => String(v ?? ""));
  const huboPenales = estado === "jugado" && penalesRaw.some((v) => v !== "");
  const [penales_favor, penales_contra] = huboPenales ? penalesRaw.map(Number) : [null, null];
  if (
    huboPenales &&
    (penalesRaw.includes("") || penales_favor === penales_contra || goles_favor === null || goles_favor !== goles_contra)
  ) {
    redirect(conAviso(ruta, "penales-error"));
  }
  const detalle = String(formData.get("detalle") ?? "").trim() || null;

  const { data, error } = await supabase
    .from("partidos")
    .update({
      torneo_id,
      fecha,
      hora,
      rival,
      condicion,
      estado,
      goles_favor,
      goles_contra,
      penales_favor,
      penales_contra,
      detalle,
    })
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) redirect(conAviso(ruta, "guardado-error"));

  revalidatePath("/", "layout");
  redirect(conAviso(ruta, pasoAJugado ? "guardado-jugado" : "guardado"));
}

export async function deletePartido(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("partidos").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/partidos", error ? "eliminado-error" : "eliminado"));
}

const TIPOS_EVENTO = ["gol", "asistencia", "amarilla", "roja", "mvp"];
const TOPE_POR_CARGA = 20;

/** Cada gol/asistencia/tarjeta es una fila: "3 goles" inserta tres. */
export async function addEvento(partidoId: string, formData: FormData) {
  const ruta = `/admin/partidos/${partidoId}`;
  const jugador_id = String(formData.get("jugador_id") ?? "");
  const tipo = String(formData.get("tipo") ?? "");
  const pedida = Number(formData.get("cantidad") ?? 1);
  if (!jugador_id || !TIPOS_EVENTO.includes(tipo) || !Number.isInteger(pedida) || pedida < 1) {
    redirect(conAviso(ruta, "evento-error"));
  }

  const cantidad = tipo === "mvp" || tipo === "roja" ? 1 : Math.min(pedida, TOPE_POR_CARGA);
  const supabase = await createClient();
  const { error } = await supabase
    .from("eventos_partido")
    .insert(Array.from({ length: cantidad }, () => ({ partido_id: partidoId, jugador_id, tipo })));
  if (error) redirect(conAviso(ruta, "evento-error"));

  revalidatePath("/", "layout");
}

export async function deleteEventos(ids: string[]) {
  if (ids.length === 0) return;
  const supabase = await createClient();
  await supabase.from("eventos_partido").delete().in("id", ids);
  revalidatePath("/", "layout");
}
