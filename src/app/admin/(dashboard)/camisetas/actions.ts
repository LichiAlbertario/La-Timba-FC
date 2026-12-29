"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { createClient } from "@/lib/supabase/server";
import { subirImagenAClub } from "@/lib/storage";

function readFields(formData: FormData) {
  return {
    tipo: String(formData.get("tipo") ?? "camiseta"),
    temporada: String(formData.get("temporada") ?? "").trim() || null,
    descripcion: String(formData.get("descripcion") ?? "").trim() || null,
    orden: formData.get("orden") ? Number(formData.get("orden")) : 0,
  };
}

export async function createCamisetaEscudo(formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  const imagen_url = await subirImagenAClub(supabase, formData.get("imagen"), "camisetas-escudos").catch(() => null);
  if (!imagen_url) redirect(conAviso("/admin/camisetas", "item-error"));

  const { error } = await supabase.from("camisetas_escudos").insert({ ...fields, imagen_url });
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/camisetas", error ? "item-error" : "item-creado"));
}

export async function updateCamisetaEscudo(id: string, formData: FormData) {
  const supabase = await createClient();
  const fields = readFields(formData);
  const ruta = `/admin/camisetas/${id}`;
  const nuevaImagen = await subirImagenAClub(supabase, formData.get("imagen"), "camisetas-escudos").catch(() => false as const);
  if (nuevaImagen === false) redirect(conAviso(ruta, "guardado-error"));

  const update: Record<string, unknown> = { ...fields };
  if (nuevaImagen) update.imagen_url = nuevaImagen;

  const { data, error } = await supabase.from("camisetas_escudos").update(update).eq("id", id).select("id");
  if (error || data.length === 0) redirect(conAviso(ruta, "guardado-error"));
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/camisetas", "guardado"));
}

export async function deleteCamisetaEscudo(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("camisetas_escudos").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/camisetas", error ? "eliminado-error" : "eliminado"));
}
