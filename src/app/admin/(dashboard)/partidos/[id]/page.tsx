import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { EventoPartido, Jugador, Partido, Torneo } from "@/types/database";
import { addEvento, deleteEventos, deletePartido, updatePartido } from "../actions";
import { Minus, Plus } from "lucide-react";
import { Aviso } from "@/components/admin/Aviso";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";
import {
  cardClass,
  dangerButtonClass,
  inputClass,
  labelClass,
  linkButtonClass,
  primaryButtonClass,
} from "@/lib/admin-ui";
import { nombreCompleto } from "@/lib/format";

const tipoLabel: Record<EventoPartido["tipo"], string> = {
  gol: "Gol",
  asistencia: "Asistencia",
  amarilla: "Amarilla",
  roja: "Roja",
  mvp: "Jugador del partido",
};

const pasoClass =
  "flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 text-timba-navy transition hover:bg-timba-blue/15";

export default async function EditarPartidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const supabase = await createClient();

  const [{ data: partido }, { data: torneos }, { data: jugadores }, { data: eventos }] =
    await Promise.all([
      supabase.from("partidos").select("*").eq("id", id).maybeSingle<Partido>(),
      supabase.from("torneos").select("*").order("fecha_inicio", { ascending: false }),
      supabase.from("jugadores").select("*").order("numero", { ascending: true }),
      supabase
        .from("eventos_partido")
        .select("*")
        .eq("partido_id", id)
        .order("created_at", { ascending: true }),
    ]);

  if (!partido) notFound();

  const jugadoresMap = new Map((jugadores as Jugador[] | null)?.map((j) => [j.id, j]));
  const updatePartidoWithId = updatePartido.bind(null, id);
  const addEventoWithId = addEvento.bind(null, id);

  // Una linea por jugador y tipo, con la cantidad ("Gol x3"), en vez de una por gol.
  const grupos = Array.from(
    Map.groupBy((eventos as EventoPartido[] | null) ?? [], (e) => `${e.tipo}:${e.jugador_id}`).values(),
  );
  const golesCargados = grupos.flat().filter((e) => e.tipo === "gol").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-timba-navy-dark">vs {partido.rival}</h1>
          <Link href={`/admin/partidos/${partido.id}/formacion`} className={linkButtonClass}>
            Formación
          </Link>
        </div>
        <form action={deletePartido}>
          <input type="hidden" name="id" value={partido.id} />
          <ConfirmSubmitButton
            confirmMessage="¿Eliminar este partido? También se borran sus goles/asistencias/tarjetas."
            className={dangerButtonClass}
          >
            Eliminar partido
          </ConfirmSubmitButton>
        </form>
      </div>

      <Aviso codigo={aviso} />

      {/* La key rearma el form con lo recien guardado: sin eso React lo resetea a los valores viejos. */}
      <form key={JSON.stringify(partido)} action={updatePartidoWithId} className={`${cardClass} flex flex-col gap-3`}>
        <p className="font-semibold text-timba-navy">Datos del partido</p>

        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="torneo_id">Torneo</label>
          <select id="torneo_id" name="torneo_id" defaultValue={partido.torneo_id ?? ""} className={inputClass}>
            <option value="">Sin torneo</option>
            {(torneos as Torneo[] | null)?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="fecha">Fecha</label>
            <input id="fecha" name="fecha" type="date" required defaultValue={partido.fecha} className={inputClass} />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="hora">Hora</label>
            <input id="hora" name="hora" type="time" defaultValue={partido.hora ?? ""} className={inputClass} />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="rival">Rival</label>
          <input id="rival" name="rival" required defaultValue={partido.rival} className={inputClass} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="condicion">Condición</label>
            <select id="condicion" name="condicion" defaultValue={partido.condicion} className={inputClass}>
              <option value="local">Local</option>
              <option value="visitante">Visitante</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="estado">Estado</label>
            <select id="estado" name="estado" defaultValue={partido.estado} className={inputClass}>
              <option value="programado">Programado</option>
              <option value="jugado">Jugado</option>
              <option value="suspendido">Suspendido</option>
            </select>
          </div>
        </div>

        <p className="text-sm text-black/50">
          Si el partido ya se jugó, cargá el resultado acá (marcá Estado = Jugado):
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="goles_favor">Goles La Timba</label>
            <input
              id="goles_favor"
              name="goles_favor"
              type="number"
              min={0}
              defaultValue={partido.goles_favor ?? ""}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="goles_contra">Goles rival</label>
            <input
              id="goles_contra"
              name="goles_contra"
              type="number"
              min={0}
              defaultValue={partido.goles_contra ?? ""}
              className={inputClass}
            />
          </div>
        </div>

        <p className="text-sm text-black/50">Solo si empataron y se definió por penales:</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="penales_favor">Penales La Timba</label>
            <input
              id="penales_favor"
              name="penales_favor"
              type="number"
              min={0}
              defaultValue={partido.penales_favor ?? ""}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="penales_contra">Penales rival</label>
            <input
              id="penales_contra"
              name="penales_contra"
              type="number"
              min={0}
              defaultValue={partido.penales_contra ?? ""}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="detalle">Detalle (opcional)</label>
          <textarea
            id="detalle"
            name="detalle"
            rows={3}
            placeholder="Ej: quiénes patearon los penales"
            defaultValue={partido.detalle ?? ""}
            className={inputClass}
          />
        </div>

        <SubmitButton>Guardar cambios</SubmitButton>
      </form>

      <div className={`${cardClass} flex flex-col gap-3`}>
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-timba-navy">Goles / asistencias / tarjetas</p>
          {partido.goles_favor !== null && (
            <p className={`text-sm font-medium ${golesCargados === partido.goles_favor ? "text-emerald-700" : "text-amber-700"}`}>
              {golesCargados} de {partido.goles_favor} goles cargados
            </p>
          )}
        </div>

        <form action={addEventoWithId} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1">
            <label className={labelClass} htmlFor="jugador_id">Jugador</label>
            <select id="jugador_id" name="jugador_id" required className={inputClass}>
              <option value="">Elegir jugador</option>
              {(jugadores as Jugador[] | null)?.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.numero != null ? `#${j.numero} ` : ""}
                  {nombreCompleto(j)}
                  {!j.activo ? " (inactivo)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="tipo">Tipo</label>
            <select id="tipo" name="tipo" required className={inputClass}>
              <option value="gol">Gol</option>
              <option value="asistencia">Asistencia</option>
              <option value="amarilla">Amarilla</option>
              <option value="roja">Roja</option>
              <option value="mvp">Jugador del partido</option>
            </select>
          </div>
          <div className="flex flex-col gap-1 sm:w-24">
            <label className={labelClass} htmlFor="cantidad">Cantidad</label>
            <input
              id="cantidad"
              name="cantidad"
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              defaultValue={1}
              required
              className={inputClass}
            />
          </div>
          <SubmitButton className={primaryButtonClass}>Agregar</SubmitButton>
        </form>

        <div className="flex flex-col divide-y divide-black/5">
          {grupos.map((grupo) => {
            const { tipo, jugador_id } = grupo[0];
            const jugador = jugadoresMap.get(jugador_id);
            const nombre = jugador ? nombreCompleto(jugador) : "Jugador eliminado";
            const admiteVarios = tipo !== "mvp" && tipo !== "roja";
            return (
              <div key={`${tipo}:${jugador_id}`} className="flex items-center justify-between gap-3 py-2">
                <p className="text-sm text-timba-navy-dark">
                  {tipoLabel[tipo]} — {nombre}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  {admiteVarios && (
                    <>
                      <form action={deleteEventos.bind(null, [grupo[grupo.length - 1].id])}>
                        <SubmitButton className={pasoClass} ariaLabel={`Restar uno a ${nombre}`}>
                          <Minus size={16} />
                        </SubmitButton>
                      </form>
                      <span className="w-6 text-center font-bold tabular-nums text-timba-navy-dark">
                        {grupo.length}
                      </span>
                      <form action={addEventoWithId} className="mr-2">
                        <input type="hidden" name="jugador_id" value={jugador_id} />
                        <input type="hidden" name="tipo" value={tipo} />
                        <SubmitButton className={pasoClass} ariaLabel={`Sumar uno a ${nombre}`}>
                          <Plus size={16} />
                        </SubmitButton>
                      </form>
                    </>
                  )}
                  <form action={deleteEventos.bind(null, grupo.map((e) => e.id))}>
                    <ConfirmSubmitButton confirmMessage={`¿Quitar todo esto de ${nombre}?`} className={dangerButtonClass}>
                      Quitar
                    </ConfirmSubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
          {eventos?.length === 0 && (
            <p className="py-2 text-sm text-black/50">Sin eventos cargados todavía.</p>
          )}
        </div>
      </div>
    </div>
  );
}
