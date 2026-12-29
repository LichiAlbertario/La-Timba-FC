import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormacionJugador, Jugador, Partido } from "@/types/database";
import { slotsAgrupados } from "@/lib/formacion";
import {
  actualizarEsquema,
  agregarSuplente,
  crearFormacion,
  eliminarFormacion,
  espejarFormacion,
  guardarTitulares,
  quitarSuplente,
} from "./actions";
import { Aviso } from "@/components/admin/Aviso";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";
import { EsquemaSelect } from "@/components/admin/EsquemaSelect";
import { SubmitButton } from "@/components/admin/SubmitButton";
import {
  cardClass,
  dangerButtonClass,
  inputClass,
  labelClass,
  linkButtonClass,
  primaryButtonClass,
} from "@/lib/admin-ui";
import { nombreCompleto } from "@/lib/format";

function etiquetaJugador(j: Jugador) {
  return `${j.numero != null ? `#${j.numero} ` : ""}${nombreCompleto(j)}${j.activo ? "" : " (inactivo)"}`;
}

function etiquetaLado(indice: number, total: number) {
  if (total === 1) return null;
  if (indice === 0) return "derecha";
  return indice === total - 1 ? "izquierda" : null;
}

export default async function FormacionPartidoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const supabase = await createClient();

  const [{ data: partido }, { data: jugadores }, { data: formacion }] = await Promise.all([
    supabase.from("partidos").select("*").eq("id", id).maybeSingle<Partido>(),
    supabase.from("jugadores").select("*").order("numero", { ascending: true }),
    supabase
      .from("formaciones")
      .select("*, formacion_jugadores(*)")
      .eq("partido_id", id)
      .maybeSingle<{ id: string; esquema: string; formacion_jugadores: FormacionJugador[] }>(),
  ]);

  if (!partido) notFound();

  const jugadoresList = (jugadores as Jugador[] | null) ?? [];
  const jugadorPorId = new Map(jugadoresList.map((j) => [j.id, j]));
  const convocados = formacion?.formacion_jugadores ?? [];
  const titulares = convocados.filter((f) => f.titular);
  const suplentes = convocados.filter((f) => !f.titular);
  const titularPorSlot = new Map(titulares.map((f) => [f.posicion_slot, f.jugador_id]));
  const idsConvocados = new Set(convocados.map((f) => f.jugador_id));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-bold text-timba-navy-dark">Formación · vs {partido.rival}</h1>
        <Link href={`/admin/partidos/${id}`} className={linkButtonClass}>
          Volver al partido
        </Link>
      </div>
      <Aviso codigo={aviso} />

      {!formacion ? (
        <form action={crearFormacion.bind(null, id)} className={`${cardClass} flex flex-col gap-4`}>
          <EsquemaSelect />
          <SubmitButton>Crear formación</SubmitButton>
        </form>
      ) : (
        <>
          <div className={`${cardClass} flex flex-col gap-4`}>
            <form
              key={formacion.esquema}
              action={actualizarEsquema.bind(null, formacion.id, id)}
              className="flex flex-col gap-4"
            >
              <EsquemaSelect inicial={formacion.esquema} />
              <SubmitButton>Actualizar esquema</SubmitButton>
            </form>
            <form action={eliminarFormacion.bind(null, formacion.id, id)}>
              <ConfirmSubmitButton
                confirmMessage="¿Eliminar la formación de este partido?"
                className={dangerButtonClass}
              >
                Eliminar formación
              </ConfirmSubmitButton>
            </form>
          </div>

          <div className={`${cardClass} flex flex-col gap-5`}>
            <div>
              <p className="font-semibold text-timba-navy">Titulares</p>
              <p className="text-sm text-black/60">
                Cargá cada línea <strong>de derecha a izquierda</strong>, mirando hacia el arco rival: el 1 es
                el que juega más a la derecha.
              </p>
            </div>
            <form
              key={`${formacion.esquema}:${JSON.stringify([...titularPorSlot])}`}
              action={guardarTitulares.bind(null, formacion.id, id, formacion.esquema)}
              className="flex flex-col gap-5"
            >
              {slotsAgrupados(formacion.esquema).map((grupo) => (
                <fieldset key={grupo.etiqueta} className="flex flex-col gap-2">
                  <legend className="mb-2 font-semibold text-timba-navy-dark">{grupo.etiqueta}</legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {grupo.slots.map((s, i) => (
                      <label key={s.slot} className={`${labelClass} flex min-w-0 flex-col gap-1`}>
                        {[i + 1, etiquetaLado(i, grupo.slots.length)].filter(Boolean).join(" · ")}
                        <select
                          name={`slot_${s.slot}`}
                          defaultValue={titularPorSlot.get(s.slot) ?? ""}
                          className={inputClass}
                        >
                          <option value="">— vacío —</option>
                          {jugadoresList.map((j) => (
                            <option key={j.id} value={j.id}>
                              {etiquetaJugador(j)}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <SubmitButton>Guardar titulares</SubmitButton>
            </form>
            {titulares.length > 0 && (
              <form
                action={espejarFormacion.bind(null, formacion.id, id, formacion.esquema)}
                className="flex flex-wrap items-center gap-3 border-t border-black/5 pt-4"
              >
                <SubmitButton className={linkButtonClass}>Dar vuelta la formación</SubmitButton>
                <p className="text-sm text-black/50">Si quedó al revés, cambia derecha por izquierda.</p>
              </form>
            )}
          </div>

          <div className={`${cardClass} flex flex-col gap-3`}>
            <p className="font-semibold text-timba-navy">Suplentes</p>

            <form action={agregarSuplente.bind(null, formacion.id, id)} className="flex items-end gap-2">
              <select name="jugador_id" required aria-label="Suplente" className={`${inputClass} min-w-0 flex-1`}>
                <option value="">Elegir jugador</option>
                {jugadoresList
                  .filter((j) => !idsConvocados.has(j.id))
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {etiquetaJugador(j)}
                    </option>
                  ))}
              </select>
              <SubmitButton className={primaryButtonClass}>Agregar</SubmitButton>
            </form>

            <div className="flex flex-col divide-y divide-black/5">
              {suplentes.map((s) => {
                const jugador = jugadorPorId.get(s.jugador_id);
                return (
                  <div key={s.id} className="flex items-center justify-between py-2">
                    <span className="text-sm text-timba-navy-dark">
                      {jugador ? etiquetaJugador(jugador) : "Jugador eliminado"}
                    </span>
                    <form action={quitarSuplente.bind(null, s.id)}>
                      <ConfirmSubmitButton confirmMessage="¿Quitar del banco?" className={dangerButtonClass}>
                        Quitar
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                );
              })}
              {suplentes.length === 0 && (
                <p className="py-2 text-sm text-black/50">Sin suplentes cargados.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
