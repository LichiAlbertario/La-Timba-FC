import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Solo el admin necesita sesion: el sitio publico se sirve directo, sin pasar por aca.
  matcher: ["/admin/:path*"],
};
