"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { createClient } from "@/lib/supabase/server";
import { subirImagenAClub } from "@/lib/storage";

export async function createRival(formData: FormData) {
  const nombre = String(formData.get("nombre") ?? "").trim();
  if (!nombre) redirect(conAviso("/admin/rivales", "rival-error"));

  const supabase = await createClient();
  const escudo_url = await subirImagenAClub(supabase, formData.get("escudo"), "rivales").catch(() => false as const);
  if (escudo_url === false) redirect(conAviso("/admin/rivales", "rival-error"));

  const { error } = await supabase.from("rivales").insert({ nombre, escudo_url });
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/rivales", error ? "rival-error" : "rival-creado"));
}

export async function updateRival(id: string, formData: FormData) {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const ruta = `/admin/rivales/${id}`;
  if (!nombre) redirect(conAviso(ruta, "guardado-error"));

  const supabase = await createClient();
  const nuevoEscudo = await subirImagenAClub(supabase, formData.get("escudo"), "rivales").catch(() => false as const);
  if (nuevoEscudo === false) redirect(conAviso(ruta, "guardado-error"));

  const update: Record<string, unknown> = { nombre };
  if (nuevoEscudo) update.escudo_url = nuevoEscudo;

  const { data, error } = await supabase.from("rivales").update(update).eq("id", id).select("id");
  if (error || data.length === 0) redirect(conAviso(ruta, "guardado-error"));
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/rivales", "guardado"));
}

export async function deleteRival(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { error } = await supabase.from("rivales").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect(conAviso("/admin/rivales", error ? "eliminado-error" : "eliminado"));
}
