import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventosPorPartidos, getFormacionDePartido, getJugadores, getPartidoPorId, getTorneos } from "@/lib/queries";
import { penalesDe, RESULTADO_UI, resultadoDe } from "@/lib/stats";
import { buscarEscudoRival, getEscudosRivales } from "@/lib/escudos-rivales";
import { Cancha } from "@/components/site/Cancha";
import { EscudoRival } from "@/components/site/EscudoRival";
import { cardClass, displayTitleClass, eyebrowClass, tableHeadClass } from "@/lib/site-ui";
import { formatFechaCorta, nombreCompleto } from "@/lib/format";
import type { Jugador } from "@/types/database";

/** Cada pagina se arma en la primera visita y queda guardada. */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const partido = await getPartidoPorId(id);
  return { title: partido ? `vs ${partido.rival} · La Timba FC` : "Resultado · La Timba FC" };
}

interface FilaJugador {
  jugador: Jugador;
  goles: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  mvp: boolean;
}

export default async function ResultadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const partido = await getPartidoPorId(id);
  if (!partido || partido.estado !== "jugado") notFound();

  const [eventos, jugadores, escudosRivales, torneos, { formacion, titulares, suplentes }] = await Promise.all([
    getEventosPorPartidos([id]),
    getJugadores(false),
    getEscudosRivales(),
    getTorneos(),
    getFormacionDePartido(id),
  ]);

  const jugadoresMap = new Map(jugadores.map((j) => [j.id, j]));

  const filasPorJugador = new Map<string, FilaJugador>();
  for (const e of eventos) {
    const jugador = jugadoresMap.get(e.jugador_id);
    if (!jugador) continue;
    if (!filasPorJugador.has(jugador.id)) {
      filasPorJugador.set(jugador.id, {
        jugador,
        goles: 0,
        asistencias: 0,
        amarillas: 0,
        rojas: 0,
        mvp: false,
      });
    }
    const fila = filasPorJugador.get(jugador.id)!;
    if (e.tipo === "gol") fila.goles += 1;
    else if (e.tipo === "asistencia") fila.asistencias += 1;
    else if (e.tipo === "amarilla") fila.amarillas += 1;
    else if (e.tipo === "roja") fila.rojas += 1;
    else if (e.tipo === "mvp") fila.mvp = true;
  }

  const filas = Array.from(filasPorJugador.values()).sort(
    (a, b) =>
      b.goles - a.goles ||
      b.asistencias - a.asistencias ||
      (a.jugador.numero ?? 99) - (b.jugador.numero ?? 99),
  );

  const ui = RESULTADO_UI[resultadoDe(partido)];
  const penales = penalesDe(partido);
  const torneo = torneos.find((t) => t.id === partido.torneo_id);
  const hayFormacion = formacion !== null && titulares.length > 0;
  const columnas = [
    { titulo: "Goles", valor: (f: FilaJugador) => f.goles },
    { titulo: "Asistencias", valor: (f: FilaJugador) => f.asistencias },
    { titulo: "Amarillas", valor: (f: FilaJugador) => f.amarillas },
    { titulo: "Rojas", valor: (f: FilaJugador) => f.rojas },
  ].filter((c) => c.titulo !== "Asistencias" || filas.some((f) => f.asistencias > 0));

  const escudoTimba = (
    <div className="flex flex-col items-center gap-2 text-center">
      <Image src="/escudo-card.webp" alt="" width={64} height={64} unoptimized className="rounded-full" />
      <span className="font-semibold text-timba-navy-dark">La Timba</span>
    </div>
  );
  const escudoRival = (
    <div className="flex flex-col items-center gap-2 text-center">
      <EscudoRival
        nombre={partido.rival}
        escudoUrl={buscarEscudoRival(escudosRivales, partido.rival)}
        size={64}
      />
      <span className="font-semibold text-timba-navy-dark">{partido.rival}</span>
    </div>
  );

  return (
    <div>
      <Link href="/resultados" className="text-sm font-medium text-timba-navy hover:underline">
        ← Resultados
      </Link>
      <h1 className={`${displayTitleClass} mb-6 mt-2`}>vs. {partido.rival}</h1>

      <div className={`${cardClass} mb-6`}>
        <div className="mx-auto grid max-w-xl grid-cols-[1fr_auto_1fr] items-center gap-4">
          {escudoTimba}
          <div className="text-center">
            <p className="whitespace-nowrap font-display text-5xl font-semibold tabular-nums text-timba-navy-dark">
              {partido.goles_favor ?? 0} - {partido.goles_contra ?? 0}
            </p>
            <p className={`mt-1 text-sm font-semibold ${ui.texto}`}>{ui.nombre}</p>
            {penales && <p className="text-sm text-black/50">{penales}</p>}
          </div>
          {escudoRival}
        </div>
        <p className="mt-5 text-center text-sm text-black/50">
          {[
            formatFechaCorta(partido.fecha),
            partido.hora && `${partido.hora.slice(0, 5)} hs`,
            partido.condicion === "local" ? "Local" : "Visitante",
            torneo?.nombre,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {partido.detalle && (
          <p className="mx-auto mt-3 max-w-xl whitespace-pre-line text-center text-sm text-black/60">{partido.detalle}</p>
        )}
      </div>

      <div className={hayFormacion ? "grid grid-cols-1 items-start gap-6 lg:grid-cols-[3fr_2fr]" : ""}>
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-sm">
            <thead>
              <tr className={tableHeadClass}>
                <th className="py-2 pr-2">Jugador</th>
                {columnas.map((c) => (
                  <th key={c.titulo} className="px-2 py-2 text-center">
                    {c.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.jugador.id} className="border-t border-black/5">
                  <td className="py-2 pr-2 font-medium text-timba-navy-dark">
                    <Link href={`/plantel/${f.jugador.id}`} className="hover:underline">
                      {nombreCompleto(f.jugador)}
                    </Link>
                    {f.mvp && (
                      <span className="ml-2 rounded-full bg-timba-gold/20 px-2 py-0.5 text-xs font-semibold text-timba-navy-dark">
                        Figura
                      </span>
                    )}
                  </td>
                  {columnas.map((c) => (
                    <td key={c.titulo} className="px-2 py-2 text-center tabular-nums">
                      {c.valor(f) || <span className="text-black/20">–</span>}
                    </td>
                  ))}
                </tr>
              ))}
              {filas.length === 0 && (
                <tr>
                  <td colSpan={columnas.length + 1} className="py-6 text-center text-black/50">
                    No hay goles ni tarjetas cargadas para este partido.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {hayFormacion && (
          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-3`}>Formación · {formacion.esquema}</p>
            <Cancha
              esquema={formacion.esquema}
              jugadorPorSlot={new Map(titulares.map((t) => [t.slot, t.jugador]))}
            />
            {suplentes.length > 0 && (
              <p className="mt-3 text-sm text-black/60">
                <span className="font-semibold">Suplentes:</span> {suplentes.map(nombreCompleto).join(", ")}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
