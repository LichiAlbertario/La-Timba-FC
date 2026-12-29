import Link from "next/link";
import { getEventosPorPartidos, getJugadores, getResultados, getTorneos } from "@/lib/queries";
import { formatFechaDDMM } from "@/lib/format";
import { goleadoresDe, jugadorDelPartidoDe, penalesDe, RESULTADO_UI, resultadoDe } from "@/lib/stats";
import { PageHeader } from "@/components/site/PageHeader";
import { EscudoRival } from "@/components/site/EscudoRival";
import { FiltroSelect } from "@/components/site/FiltroSelect";
import { TorneoFilter } from "@/components/site/TorneoFilter";
import { cardClass } from "@/lib/site-ui";
import { buscarEscudoRival, getEscudosRivales } from "@/lib/escudos-rivales";

export const metadata = { title: "Resultados · La Timba FC" };

function opcionesDeGoles(valores: number[], todos: string) {
  const distintos = Array.from(new Set(valores)).sort((a, b) => a - b);
  return [
    { valor: "", texto: todos },
    ...distintos.map((n) => ({ valor: String(n), texto: n === 1 ? "1 gol" : `${n} goles` })),
  ];
}

export default async function ResultadosPage({
  searchParams,
}: {
  searchParams: Promise<{ torneo?: string; orden?: string; gf?: string; gc?: string }>;
}) {
  const { torneo: torneoId = "", orden = "", gf = "", gc = "" } = await searchParams;

  const [torneos, todos, jugadores, escudosRivales] = await Promise.all([
    getTorneos(),
    getResultados(torneoId),
    getJugadores(false),
    getEscudosRivales(),
  ]);

  const partidos = todos.filter(
    (p) => (!gf || String(p.goles_favor ?? 0) === gf) && (!gc || String(p.goles_contra ?? 0) === gc),
  );
  if (orden === "antiguos") partidos.reverse();

  const eventos = await getEventosPorPartidos(partidos.map((p) => p.id));
  const jugadoresMap = new Map(jugadores.map((j) => [j.id, j]));
  const nombreTorneo = new Map(torneos.map((t) => [t.id, t.nombre]));
  const porAnio = Map.groupBy(partidos, (p) => p.fecha.slice(0, 4));

  return (
    <div>
      <PageHeader
        eyebrow={nombreTorneo.get(torneoId) ?? "Todos los torneos"}
        title="Resultados"
        meta={`${partidos.length} ${partidos.length === 1 ? "partido" : "partidos"}`}
      />

      <div className="mb-6 grid grid-cols-2 gap-2 max-md:[&>:nth-child(-n+2)]:col-span-2 md:flex md:flex-wrap">
        <TorneoFilter torneos={torneos} seleccionado={torneoId} />
        <FiltroSelect
          param="orden"
          etiqueta="Orden"
          valor={orden}
          opciones={[
            { valor: "", texto: "Más nuevos primero" },
            { valor: "antiguos", texto: "Más viejos primero" },
          ]}
        />
        <FiltroSelect
          param="gf"
          etiqueta="Goles de La Timba"
          valor={gf}
          opciones={opcionesDeGoles(todos.map((p) => p.goles_favor ?? 0), "Goles de La Timba")}
        />
        <FiltroSelect
          param="gc"
          etiqueta="Goles del rival"
          valor={gc}
          opciones={opcionesDeGoles(todos.map((p) => p.goles_contra ?? 0), "Goles del rival")}
        />
      </div>

      <div className="flex flex-col gap-6">
        {Array.from(porAnio, ([anio, delAnio]) => (
          <section key={anio}>
            <h2 className="mb-2 font-display text-xl font-semibold text-timba-navy-dark">{anio}</h2>
            <div className={`${cardClass} divide-y divide-black/[0.06] overflow-hidden !p-0`}>
              {delAnio.map((p) => {
                const goleadores = goleadoresDe(eventos, p.id, jugadoresMap);
                const figura = jugadorDelPartidoDe(eventos, p.id, jugadoresMap);
                const ui = RESULTADO_UI[resultadoDe(p)];
                const penales = penalesDe(p);
                const torneo = p.torneo_id && nombreTorneo.get(p.torneo_id);

                return (
                  <Link
                    key={p.id}
                    href={`/resultados/${p.id}`}
                    className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-3 px-4 py-3.5 transition-colors hover:bg-timba-blue/[0.07] sm:grid-cols-[3rem_2.5rem_1fr_auto] sm:gap-x-4 sm:px-6"
                  >
                    <span className="hidden text-sm tabular-nums text-black/50 sm:block">
                      {formatFechaDDMM(p.fecha)}
                    </span>
                    <EscudoRival nombre={p.rival} escudoUrl={buscarEscudoRival(escudosRivales, p.rival)} />
                    <div className="min-w-0">
                      <p className="font-semibold text-timba-navy-dark">{p.rival}</p>
                      <p className="text-xs text-black/50">
                        <span className="sm:hidden">{formatFechaDDMM(p.fecha)} · </span>
                        {p.condicion === "local" ? "Local" : "Visitante"}
                        {torneo && ` · ${torneo}`}
                      </p>
                      {goleadores.length > 0 && (
                        <p className="mt-1 text-sm text-black/60">{goleadores.join(", ")}</p>
                      )}
                      {figura && <p className="text-sm text-black/60">Figura: {figura}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-display text-2xl font-semibold tabular-nums text-timba-navy-dark">
                        {p.goles_favor ?? 0} - {p.goles_contra ?? 0}
                      </p>
                      <p className={`text-xs font-semibold ${ui.texto}`}>{ui.nombre}</p>
                      {penales && <p className="text-xs text-black/50">{penales}</p>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
        {partidos.length === 0 && (
          <p className="text-sm text-black/50">
            {todos.length > 0 ? "No hay partidos con esos filtros." : "Todavía no hay partidos jugados."}
          </p>
        )}
      </div>
    </div>
  );
}
