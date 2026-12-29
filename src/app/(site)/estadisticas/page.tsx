import Link from "next/link";
import {
  getEstadisticasJugadores,
  getEventosPorPartidos,
  getJugadores,
  getResultados,
  getTorneos,
} from "@/lib/queries";
import { TorneoFilter } from "@/components/site/TorneoFilter";
import { PageHeader } from "@/components/site/PageHeader";
import { RankingJugadores } from "@/components/site/RankingJugadores";
import { ResultadoReciente } from "@/components/site/ResultadoReciente";
import { TablaBalances } from "@/components/site/TablaBalances";
import { TablaEstadisticasCompleta } from "@/components/site/TablaEstadisticasCompleta";
import { cardClass, eyebrowClass, rowLinkClass } from "@/lib/site-ui";
import { balancePorGrupo, estadisticasEquipoDe, goleadasIndividualesDe, recordsEquipoDe } from "@/lib/stats";
import { formatFechaCorta, nombreCompleto } from "@/lib/format";
import { normalizarNombre } from "@/lib/escudos-rivales";
import type { EstadisticaJugador, Partido } from "@/types/database";

export const metadata = { title: "Estadísticas · La Timba FC" };

const tileClass = "rounded-2xl bg-black/[0.025] px-3 py-2.5";

function StatTile({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p className="font-display text-2xl font-semibold text-timba-navy-dark">{valor}</p>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-black/50">{etiqueta}</p>
    </div>
  );
}

function RendimientoTile({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className={`flex flex-col gap-0.5 ${tileClass}`}>
      <p className="font-display text-xl font-semibold text-timba-navy-dark">{valor}</p>
      <p className="text-xs text-black/50">{etiqueta}</p>
    </div>
  );
}

function RecordTile({
  titulo,
  partido,
  valor,
}: {
  titulo: string;
  partido: Partido | null;
  valor: (p: Partido) => string;
}) {
  const encabezado = (
    <p className="text-[11px] font-semibold uppercase tracking-wide text-black/50">{titulo}</p>
  );

  if (!partido) {
    return (
      <div className={tileClass}>
        {encabezado}
        <p className="mt-0.5 text-sm text-black/40">Sin datos.</p>
      </div>
    );
  }

  return (
    <Link href={`/resultados/${partido.id}`} className={`${tileClass} block transition-colors hover:bg-timba-blue/10`}>
      {encabezado}
      <p className="mt-0.5 font-display text-lg font-bold text-timba-navy-dark">{valor(partido)}</p>
      <p className="truncate text-xs text-black/50">
        vs. {partido.rival} · {formatFechaCorta(partido.fecha)}
      </p>
    </Link>
  );
}

function TarjetasCard({ jugadores }: { jugadores: EstadisticaJugador[] }) {
  const ranking = jugadores
    .filter((j) => j.amarillas > 0 || j.rojas > 0)
    .sort((a, b) => b.amarillas + b.rojas - (a.amarillas + a.rojas) || b.rojas - a.rojas)
    .slice(0, 5);

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <p className={eyebrowClass}>Tarjetas</p>
        {ranking.length > 0 && (
          <span className="flex items-center gap-3">
            <span role="img" aria-label="Amarillas" className="mx-1.5 h-3.5 w-2.5 rounded-[2px] bg-amber-400" />
            <span role="img" aria-label="Rojas" className="mx-1.5 h-3.5 w-2.5 rounded-[2px] bg-red-500" />
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-col divide-y divide-black/5">
        {ranking.map((j, i) => (
          <Link key={j.jugador_id} href={`/plantel/${j.jugador_id}`} className={rowLinkClass}>
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <span className="w-4 shrink-0 tabular-nums text-black/40">{i + 1}</span>
              <span className="truncate font-semibold text-timba-navy-dark">{nombreCompleto(j)}</span>
            </span>
            <span className="flex items-center gap-3 text-sm font-bold tabular-nums text-timba-navy-dark">
              <span className="w-5 text-center">{j.amarillas}</span>
              <span className="w-5 text-center">{j.rojas}</span>
            </span>
          </Link>
        ))}
        {ranking.length === 0 && <p className="py-2 text-sm text-black/50">Sin datos todavía.</p>}
      </div>
    </div>
  );
}

export default async function EstadisticasPage({
  searchParams,
}: {
  searchParams: Promise<{ torneo?: string }>;
}) {
  const { torneo: torneoId } = await searchParams;
  const [torneos, estadisticas, resultados, jugadores] = await Promise.all([
    getTorneos(),
    getEstadisticasJugadores(torneoId),
    getResultados(torneoId),
    getJugadores(false),
  ]);
  const eventos = await getEventosPorPartidos(resultados.map((p) => p.id));

  const equipo = estadisticasEquipoDe(resultados);
  const records = recordsEquipoDe(resultados);
  const ultimos5 = resultados.slice(0, 5);
  const nombreTorneo = new Map(torneos.map((t) => [t.id, t.nombre]));

  const goleadas = goleadasIndividualesDe(eventos, resultados, new Map(jugadores.map((j) => [j.id, j])));
  const porTorneo = balancePorGrupo(resultados, (p) => {
    const nombre = p.torneo_id && nombreTorneo.get(p.torneo_id);
    return p.torneo_id && nombre ? { clave: p.torneo_id, nombre } : null;
  });
  const rivalesRepetidos = balancePorGrupo(resultados, (p) => ({
    clave: normalizarNombre(p.rival),
    nombre: p.rival,
  }))
    .filter((r) => r.pj >= 2)
    .sort((a, b) => b.pj - a.pj || b.efectividad - a.efectividad)
    .slice(0, 8);

  const jugadoresConDatos = estadisticas.filter(
    (j) => j.goles > 0 || j.amarillas > 0 || j.rojas > 0 || j.jugadorDelPartido > 0 || j.partidosJugados > 0,
  );

  return (
    <div>
      <PageHeader
        eyebrow={(torneoId && nombreTorneo.get(torneoId)) || "Todos los torneos"}
        title="Estadísticas"
        action={<TorneoFilter torneos={torneos} seleccionado={torneoId ?? ""} />}
      />

      <div className="flex flex-col gap-4">
        <div className={cardClass}>
          <p className={`${eyebrowClass} mb-4`}>Resumen general</p>
          <div className="grid grid-cols-4 gap-y-4 sm:grid-cols-8">
            <StatTile etiqueta="PJ" valor={String(equipo.pj)} />
            <StatTile etiqueta="PG" valor={String(equipo.pg)} />
            <StatTile etiqueta="PE" valor={String(equipo.pe)} />
            <StatTile etiqueta="PP" valor={String(equipo.pp)} />
            <StatTile etiqueta="GF" valor={String(equipo.gf)} />
            <StatTile etiqueta="GC" valor={String(equipo.gc)} />
            <StatTile etiqueta="DG" valor={`${equipo.dg > 0 ? "+" : ""}${equipo.dg}`} />
            <StatTile etiqueta="Efect." valor={`${Math.round(equipo.efectividad)}%`} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr]">
          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-3`}>Rendimiento</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <RendimientoTile etiqueta="Prom. goles a favor" valor={equipo.promedioGF.toFixed(1)} />
              <RendimientoTile etiqueta="Prom. goles en contra" valor={equipo.promedioGC.toFixed(1)} />
              <RendimientoTile etiqueta="Vallas invictas" valor={String(equipo.vallasInvictas)} />
              <RendimientoTile etiqueta="Racha invicta actual" valor={String(equipo.rachaInvictaActual)} />
              <RendimientoTile etiqueta="% de victorias" valor={`${Math.round(equipo.porcentajeVictorias)}%`} />
              <RendimientoTile
                etiqueta="% de vallas invictas"
                valor={`${Math.round(equipo.porcentajeVallasInvictas)}%`}
              />
            </div>
          </div>

          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-3`}>Últimos 5 partidos</p>
            {ultimos5.length > 0 ? (
              <div className="flex items-center justify-between gap-2 sm:justify-start sm:gap-4">
                {ultimos5.map((p) => (
                  <ResultadoReciente
                    key={p.id}
                    partido={p}
                    torneoNombre={p.torneo_id ? nombreTorneo.get(p.torneo_id) : undefined}
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-black/50">Todavía no hay partidos jugados.</p>
            )}
            <p className="mt-3 text-xs text-black/50">Del más reciente al más antiguo.</p>
          </div>
        </div>

        <div className={cardClass}>
          <p className={`${eyebrowClass} mb-3`}>Récords de La Timba</p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <RecordTile
              titulo="Mayor goleada a favor"
              partido={records.mayorGoleadaFavor}
              valor={(p) => `${p.goles_favor ?? 0}-${p.goles_contra ?? 0}`}
            />
            <RecordTile
              titulo="Peor derrota"
              partido={records.peorDerrota}
              valor={(p) => `${p.goles_favor ?? 0}-${p.goles_contra ?? 0}`}
            />
            <RecordTile
              titulo="Partido con más goles"
              partido={records.masGoles}
              valor={(p) => `${(p.goles_favor ?? 0) + (p.goles_contra ?? 0)} goles`}
            />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <RendimientoTile etiqueta="Mayor racha de victorias" valor={String(equipo.mayorRachaVictorias)} />
            <RendimientoTile etiqueta="Mayor racha invicta" valor={String(equipo.mayorRachaInvicta)} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <RankingJugadores titulo="Goleadores" jugadores={estadisticas} valorDe={(j) => j.goles} />
          <div className={cardClass}>
            <p className={eyebrowClass}>Más goles en un partido</p>
            <div className="mt-2 flex flex-col divide-y divide-black/5">
              {goleadas.map(({ jugador, partido, goles }) => (
                <Link
                  key={`${partido.id}-${jugador.id}`}
                  href={`/resultados/${partido.id}`}
                  className={rowLinkClass}
                >
                  <span className="min-w-0 truncate text-sm">
                    <span className="font-semibold text-timba-navy-dark">{nombreCompleto(jugador)}</span>{" "}
                    <span className="text-black/50">
                      vs. {partido.rival} · {formatFechaCorta(partido.fecha)}
                    </span>
                  </span>
                  <span className="text-sm font-bold tabular-nums text-timba-navy-dark">{goles}</span>
                </Link>
              ))}
              {goleadas.length === 0 && <p className="py-2 text-sm text-black/50">Sin datos todavía.</p>}
            </div>
          </div>
          <TarjetasCard jugadores={estadisticas} />
          <RankingJugadores
            titulo="Jugador del partido"
            jugadores={estadisticas}
            valorDe={(j) => j.jugadorDelPartido}
          />
        </div>

        {!torneoId && porTorneo.length > 0 && (
          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-2`}>Rendimiento por torneo</p>
            <TablaBalances titulo="Torneo" filas={porTorneo} hrefDe={(f) => `/estadisticas?torneo=${f.clave}`} />
          </div>
        )}

        {rivalesRepetidos.length > 0 && (
          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-2`}>Rivales más enfrentados</p>
            <TablaBalances titulo="Rival" filas={rivalesRepetidos} />
          </div>
        )}

        <div className={cardClass}>
          <p className={`${eyebrowClass} mb-3`}>Estadísticas individuales completas</p>
          <TablaEstadisticasCompleta jugadores={jugadoresConDatos} />
        </div>
      </div>
    </div>
  );
}
