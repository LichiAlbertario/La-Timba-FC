import { createClient } from "@/lib/supabase/server";
import type { Jugador } from "@/types/database";
import { createJugador } from "./actions";
import { Aviso } from "@/components/admin/Aviso";
import { Desplegable } from "@/components/admin/Desplegable";
import { ListaJugadores } from "@/components/admin/ListaJugadores";
import { ImagenInput } from "@/components/admin/ImagenInput";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { inputClass, labelClass } from "@/lib/admin-ui";
import { POSICIONES } from "@/lib/posiciones";

export default async function JugadoresPage({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { aviso } = await searchParams;
  const supabase = await createClient();
  const { data: jugadores } = await supabase
    .from("jugadores")
    .select("*")
    .order("numero", { ascending: true, nullsFirst: false });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold text-timba-navy-dark">Jugadores</h1>
      <Aviso codigo={aviso} />

      <Desplegable titulo="+ Nuevo jugador" abierto={aviso === "jugador-error"}>
        <form action={createJugador} encType="multipart/form-data" className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="nombre">Nombre <span className="text-red-600">*</span></label>
              <input id="nombre" name="nombre" required className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="apellido">Apellido <span className="text-red-600">*</span></label>
              <input id="apellido" name="apellido" required className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="apodo">Apodo</label>
              <input id="apodo" name="apodo" className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="numero">Número</label>
              <input id="numero" name="numero" type="number" className={inputClass} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="posicion">Posición</label>
            <select id="posicion" name="posicion" defaultValue="" className={inputClass}>
              <option value="">Sin especificar</option>
              {POSICIONES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="foto">Foto</label>
            <ImagenInput id="foto" name="foto" />
          </div>
          <label className="flex items-center gap-2 text-sm text-black/70">
            <input type="checkbox" name="activo" defaultChecked className="h-4 w-4" />
            Jugador activo
          </label>
          <SubmitButton>Agregar jugador</SubmitButton>
        </form>
      </Desplegable>

      <ListaJugadores jugadores={(jugadores as Jugador[] | null) ?? []} />
    </div>
  );
}
