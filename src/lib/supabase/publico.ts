import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente de solo lectura para el sitio publico. No mira cookies, asi las
 * paginas se pueden guardar ya armadas, y las respuestas quedan cacheadas.
 * Lo que se guarda desde el admin se ve al instante (revalidatePath); un
 * cambio hecho directo en la base puede tardar hasta un minuto.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 60 } }) },
    },
  );
}
