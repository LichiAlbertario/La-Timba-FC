"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conAviso } from "@/lib/avisos";
import { codigoDePost } from "@/lib/instagram";
import { createClient } from "@/lib/supabase/server";

export async function createInstagramPost(formData: FormData) {
  const codigo = codigoDePost(String(formData.get("embed_code") ?? ""));
  const fecha = String(formData.get("fecha") ?? "") || null;
  const descripcion = String(formData.get("descripcion") ?? "").trim() || null;

  if (!codigo) redirect(conAviso("/admin/instagram", "post-error"));

  const supabase = await createClient();
  const { error } = await supabase
    .from("instagram_posts")
    .insert({ embed_code: `https://www.instagram.com/p/${codigo}/`, fecha, descripcion });

  revalidatePath("/", "layout");
  redirect(conAviso("/admin/instagram", error ? "post-error" : "post-creado"));
}

export async function deleteInstagramPost(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const { error } = await supabase.from("instagram_posts").delete().eq("id", id);

  revalidatePath("/", "layout");
  redirect(conAviso("/admin/instagram", error ? "eliminado-error" : "eliminado"));
}
