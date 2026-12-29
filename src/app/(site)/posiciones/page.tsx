import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getLlaves, getResultados, getTablaPosiciones, getTorneos } from "@/lib/queries";
import { CuadroLlaves } from "@/components/site/CuadroLlaves";
import { PageHeader } from "@/components/site/PageHeader";
import { TablaPosiciones } from "@/components/site/TablaPosiciones";
import { getEscudosRivales } from "@/lib/escudos-rivales";
import { esLaTimba } from "@/lib/posiciones";
import { cardClass } from "@/lib/site-ui";
import { estadisticasEquipoDe } from "@/lib/stats";
import type { TablaPosicionFila } from "@/types/database";

export const metadata = { title: "Posiciones · La Timba FC" };

function formatActualizado(iso: string) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(iso));
}

function Zonas({ filas }: { filas: TablaPosicionFila[] }) {
  const zonas = Map.groupBy(filas, (f) => f.zona_nombre ?? "General");
  return Array.from(zonas, ([zona, filasZona]) => (
    <div key={zona} className="overflow-x-auto">
      {zonas.size > 1 && (
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">{zona}</p>
      )}
      <TablaPosiciones filas={filasZona} />
    </div>
  ));
}

/** "1° de 11", mirando la zona en la que jugo La Timba. */
function puestoDe(filas: TablaPosicionFila[]): string | null {
  const timba = filas.find((f) => esLaTimba(f.equipo_nombre));
  if (!timba) return null;
  const zona = filas.filter((f) => f.zona_nombre === timba.zona_nombre);
  return `${zona.indexOf(timba) + 1}° de ${zona.length}`;
}

export default async function PosicionesPage() {
  const [torneos, tablas, llaves, resultados, escudos] = await Promise.all([
    getTorneos(),
    getTablaPosiciones(),
    getLlaves(),
    getResultados(),
    getEscudosRivales(),
  ]);
  const tablaPorTorneo = Map.groupBy(tablas, (f) => f.torneo_id);
  const llavesPorTorneo = Map.groupBy(llaves, (l) => l.torneo_id);
  const resultadosPorTorneo = Map.groupBy(resultados, (p) => p.torneo_id);

  const actual = torneos.find((t) => t.activo);
  const filasActual = (actual && tablaPorTorneo.get(actual.id)) ?? [];
  const llavesActual = (actual && llavesPorTorneo.get(actual.id)) ?? [];
  const ultimaActualizacion = filasActual
    .map((f) => f.actualizado_en)
    .sort()
    .at(-1);

  const finalizados = torneos
    // Los amistosos estan agrupados como un torneo, pero no tienen posiciones.
    .filter((t) => !t.activo && t.nombre !== "Amistosos")
    .map((torneo) => {
      const guardadas = tablaPorTorneo.get(torneo.id) ?? [];
      return {
        torneo,
        // Una tabla terminada con todo en cero no es real: quedo guardada antes de que arranque el torneo.
        filas: guardadas.some((f) => f.pj > 0) ? guardadas : [],
        cruces: llavesPorTorneo.get(torneo.id) ?? [],
        campania: estadisticasEquipoDe(resultadosPorTorneo.get(torneo.id) ?? []),
      };
    })
    .filter(({ filas, cruces, campania }) => filas.length > 0 || cruces.length > 0 || campania.pj > 0);
  // Si no hay torneo en juego, la ultima tabla se muestra abierta para no esconderla.
  const ultimaTabla = actual ? undefined : finalizados.find(({ filas }) => filas.length > 0)?.torneo.id;

  return (
    <div>
      <PageHeader
        eyebrow={actual?.nombre}
        title="Posiciones"
        meta={
          ultimaActualizacion
            ? `Actualizada el ${formatActualizado(ultimaActualizacion)} hs`
            : undefined
        }
      />

      {actual && (
        <div className={`${cardClass} flex flex-col gap-6 max-sm:px-4`}>
          {filasActual.length > 0 ? (
            <Zonas filas={filasActual} />
          ) : (
            <p className="text-sm text-black/50">
              Todavía no hay tabla de posiciones. Se actualiza automáticamente desde la liga.
            </p>
          )}
          {llavesActual.length > 0 && <CuadroLlaves llaves={llavesActual} escudos={escudos} />}
        </div>
      )}

      {finalizados.length > 0 && (
        <section className={actual ? "mt-10" : ""}>
          <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-tight text-timba-navy-dark">
            Torneos finalizados
          </h2>
          <div className="flex flex-col gap-3">
            {finalizados.map(({ torneo, filas, cruces, campania }) => {
              const puesto = torneo.resultado_final ?? puestoDe(filas);
              return (
                <details key={torneo.id} open={cruces.length > 0 || torneo.id === ultimaTabla} className={`${cardClass} group max-sm:px-4`}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0">
                      <span className="block font-semibold text-timba-navy-dark">{torneo.nombre}</span>
                      {puesto && (
                        <span className="mt-1.5 inline-block rounded-full bg-timba-gold/20 px-2.5 py-1 text-xs font-semibold text-timba-navy-dark">
                          La Timba: {puesto}
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      size={20}
                      className="shrink-0 text-black/40 transition-transform group-open:rotate-180"
                    />
                  </summary>

                  <div className="mt-5 flex flex-col gap-5">
                    {filas.length > 0 && <Zonas filas={filas} />}
                    {cruces.length > 0 && <CuadroLlaves llaves={cruces} escudos={escudos} />}
                    {filas.length === 0 && cruces.length === 0 && (
                      <div>
                        <p className="mb-3 text-sm text-black/50">
                          No tenemos la tabla completa. Esta fue la campaña de La Timba:
                        </p>
                        <dl className="grid grid-cols-4 gap-y-3 text-center sm:grid-cols-7">
                          {[
                            ["PJ", campania.pj],
                            ["PG", campania.pg],
                            ["PE", campania.pe],
                            ["PP", campania.pp],
                            ["GF", campania.gf],
                            ["GC", campania.gc],
                            ["DG", campania.dg > 0 ? `+${campania.dg}` : campania.dg],
                          ].map(([etiqueta, valor]) => (
                            <div key={etiqueta} className="flex flex-col-reverse">
                              <dt className="text-xs font-semibold text-black/40">{etiqueta}</dt>
                              <dd className="font-display text-xl font-semibold text-timba-navy-dark">{valor}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}
                    {campania.pj > 0 && (
                      <Link
                        href={`/resultados?torneo=${torneo.id}`}
                        className="self-start py-1 text-sm font-semibold text-timba-navy hover:underline"
                      >
                        Ver los partidos de La Timba
                      </Link>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {!actual && finalizados.length === 0 && (
        <div className={cardClass}>
          <p className="text-sm text-black/50">Todavía no hay torneos cargados.</p>
        </div>
      )}
    </div>
  );
}
