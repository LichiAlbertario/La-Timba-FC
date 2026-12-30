import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, Flame, MapPin, Trophy } from "lucide-react";
import {
  getEstadisticasJugadores,
  getEventosPorPartidos,
  getFixture,
  getFormaciones,
  getJugadores,
  getResultados,
  getTablaPosiciones,
  getTorneos,
} from "@/lib/queries";
import { Cancha } from "@/components/site/Cancha";
import { Countdown } from "@/components/site/Countdown";
import { EscudoRival } from "@/components/site/EscudoRival";
import { PageHeader } from "@/components/site/PageHeader";
import { RankingJugadores } from "@/components/site/RankingJugadores";
import { ResultadoReciente } from "@/components/site/ResultadoReciente";
import { TablaPosiciones } from "@/components/site/TablaPosiciones";
import { TablaBalances } from "@/components/site/TablaBalances";
import { formatFechaLarga, formatFechaCorta, partidoTargetIso } from "@/lib/format";
import { balancePorGrupo, estadisticasEquipoDe, goleadoresDe, penalesDe } from "@/lib/stats";
import { cardClass, eyebrowClass, eyebrowIconClass } from "@/lib/site-ui";
import { separarNombre, sinEmpezar } from "@/lib/torneos";
import { buscarEscudoRival, getEscudosRivales } from "@/lib/escudos-rivales";

const verMasClass = "text-xs font-semibold text-timba-navy hover:underline";

export default async function InicioPage() {
  const [torneos, tablas, resultados, jugadores, proximosPartidos, escudosRivales, goleadoresHistoricos, formaciones] =
    await Promise.all([
      getTorneos(),
      getTablaPosiciones(),
      getResultados(),
      getJugadores(false),
      getFixture(),
      getEscudosRivales(),
      getEstadisticasJugadores(),
      getFormaciones(),
    ]);

  const ultimo = resultados[0] ?? null;
  // Entre un torneo y otro no hay ninguno activo: se muestra el ultimo que tenga tabla.
  const torneoActivo = torneos.find((t) => t.activo);
  const torneo = torneoActivo ?? torneos.find((t) => tablas.some((f) => f.torneo_id === t.id && f.pj > 0));
  const posiciones = tablas.filter((f) => f.torneo_id === torneo?.id);
  const [goleadoresTorneo, eventosUltimo] = await Promise.all([
    torneo ? getEstadisticasJugadores(torneo.id) : [],
    ultimo ? getEventosPorPartidos([ultimo.id]) : [],
  ]);

  const proximo = proximosPartidos[0] ?? null;
  const siguientes = proximosPartidos.slice(1, 4);
  // Sin partidos por delante ni torneo en juego, la tarjeta principal anuncia el torneo que viene.
  const entreTorneos = !proximo && (!torneoActivo || sinEmpezar(torneoActivo));
  // Vienen del mas nuevo al mas viejo, con los que no tienen fecha primero: el ultimo es el que arranca antes.
  const proximoTorneo = entreTorneos ? torneos.findLast(sinEmpezar) : undefined;
  const nombreProximo = proximoTorneo && separarNombre(proximoTorneo.nombre);
  const equipo = estadisticasEquipoDe(resultados);
  const nombreTorneo = new Map(torneos.map((t) => [t.id, t.nombre]));
  const jugadoresMap = new Map(jugadores.map((j) => [j.id, j]));
  const goleadores = ultimo ? goleadoresDe(eventosUltimo, ultimo.id, jugadoresMap) : [];
  const ultimaFormacion = formaciones[0] ?? null;
  const porTorneo = balancePorGrupo(resultados, (p) => {
    const nombre = p.torneo_id && nombreTorneo.get(p.torneo_id);
    return p.torneo_id && nombre ? { clave: p.torneo_id, nombre } : null;
  });

  const numeros = [
    { valor: equipo.pj, etiqueta: "Partidos" },
    { valor: equipo.gf, etiqueta: "Goles a favor" },
    { valor: equipo.gc, etiqueta: "Goles en contra" },
    { valor: equipo.vallasInvictas, etiqueta: "Vallas invictas" },
    { valor: `${Math.round(equipo.porcentajeVictorias)}%`, etiqueta: "Victorias" },
    { valor: equipo.mayorRachaInvicta, etiqueta: "Récord invicto" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Inicio"
        title="La Timba FC"
        meta={`Todos los torneos · ${resultados.length} partidos jugados`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="order-2 flex flex-col gap-6 lg:order-1">
          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-4 flex items-center gap-2`}>
              <Trophy size={16} className={eyebrowIconClass} /> Balance
            </p>
            <div className="flex justify-between gap-2 text-center">
              <div>
                <p className="text-4xl font-bold text-emerald-600">{equipo.pg}</p>
                <p className="mt-1 text-sm text-black/50 lg:max-xl:text-xs">Victorias</p>
              </div>
              <div>
                <p className="text-4xl font-bold text-amber-500">{equipo.pe}</p>
                <p className="mt-1 text-sm text-black/50 lg:max-xl:text-xs">Empates</p>
              </div>
              <div>
                <p className="text-4xl font-bold text-red-500">{equipo.pp}</p>
                <p className="mt-1 text-sm text-black/50 lg:max-xl:text-xs">Derrotas</p>
              </div>
            </div>
          </div>

          <div className={cardClass}>
            <p className={`${eyebrowClass} mb-4 flex items-center gap-2`}>
              <Flame size={16} className={eyebrowIconClass} /> Racha actual
            </p>
            {resultados.length > 0 ? (
              <>
                <div className="flex justify-between gap-2">
                  {resultados.slice(0, 5).map((p) => (
                    <ResultadoReciente
                      key={p.id}
                      partido={p}
                      torneoNombre={p.torneo_id ? nombreTorneo.get(p.torneo_id) : undefined}
                    />
                  ))}
                </div>
                <p className="mt-3 text-xs text-black/50">Del más reciente al más antiguo.</p>
              </>
            ) : (
              <p className="text-sm text-black/50">Todavía no hay partidos jugados.</p>
            )}
          </div>

          <div className={`${cardClass} flex-1`}>
            <div className="mb-3 flex items-center justify-between">
              <p className={eyebrowClass}>Último resultado</p>
              <Link href="/resultados" className={verMasClass}>
                Ver todos
              </Link>
            </div>
            {ultimo ? (
              <Link href={`/resultados/${ultimo.id}`} className="group flex items-start gap-3">
                <EscudoRival
                  nombre={ultimo.rival}
                  escudoUrl={buscarEscudoRival(escudosRivales, ultimo.rival)}
                  size={44}
                />
                <div className="min-w-0">
                  <p className="text-lg font-semibold leading-tight text-timba-navy-dark group-hover:underline">
                    La Timba {ultimo.goles_favor} - {ultimo.goles_contra} {ultimo.rival}
                  </p>
                  <p className="mt-0.5 text-sm text-black/50">
                    {[penalesDe(ultimo), formatFechaCorta(ultimo.fecha)].filter(Boolean).join(" · ")}
                  </p>
                  {goleadores.length > 0 && (
                    <p className="mt-2 text-sm text-black/60">
                      <span className="font-semibold">Goles:</span> {goleadores.join(", ")}
                    </p>
                  )}
                </div>
              </Link>
            ) : (
              <p className="text-sm text-black/50">Todavía no hay resultados cargados.</p>
            )}
          </div>
        </div>

        <div className="relative order-1 flex flex-col overflow-hidden rounded-3xl bg-timba-navy-dark text-center text-white shadow-lg lg:order-2">
          <Image
            src="/proximo-partido-bg.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 460px, 100vw"
            className="object-cover object-top"
          />
          <div className="absolute inset-0 bg-timba-navy-dark/55 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-b from-timba-navy-dark/15 via-timba-navy-dark/65 to-timba-navy-dark" />

          {entreTorneos ? (
            <div className="relative flex flex-1 flex-col items-center px-6 pt-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-timba-gold-light">Próximo torneo</p>
              {nombreProximo?.liga && <p className="mt-1 text-sm text-white/70">{nombreProximo.liga}</p>}

              <div className="my-auto flex flex-col items-center gap-6 py-7">
                <Image
                  src="/escudo-grande.webp"
                  alt="Escudo La Timba FC"
                  width={168}
                  height={168}
                  priority
                  unoptimized
                  className="rounded-full drop-shadow-2xl"
                />
                <p className="font-display text-3xl font-semibold uppercase tracking-tight">
                  {nombreProximo?.torneo ?? "A confirmar"}
                </p>
                {proximoTorneo?.fecha_inicio ? (
                  <Countdown targetIso={partidoTargetIso(proximoTorneo.fecha_inicio, null)} />
                ) : (
                  <p className="text-sm text-white/70">Fecha de inicio a confirmar.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="relative flex flex-1 flex-col px-6 pt-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-timba-gold-light">
                Próximo partido
              </p>
              <p className="mt-1 text-sm text-white/70">
                {proximo
                  ? [
                      proximo.torneo_id && nombreTorneo.get(proximo.torneo_id),
                      proximo.condicion === "local" ? "Local" : "Visitante",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : (torneoActivo?.nombre ?? "Fecha a confirmar")}
              </p>

              <div className="my-auto flex flex-col gap-8 py-7">
                <div className="flex items-center justify-center gap-7">
                  <div className="flex w-24 flex-col items-center gap-2">
                    <Image
                      src="/escudo-card.webp"
                      alt="Escudo La Timba FC"
                      width={64}
                      height={64}
                      unoptimized
                      className="rounded-full"
                    />
                    <span className="text-xs font-semibold uppercase text-white/80">La Timba</span>
                  </div>
                  <span className="text-sm text-white/50">vs.</span>
                  <div className="flex w-24 flex-col items-center gap-2">
                    {proximo ? (
                      <EscudoRival
                        nombre={proximo.rival}
                        escudoUrl={buscarEscudoRival(escudosRivales, proximo.rival)}
                        size={64}
                        variant="dark"
                      />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-white/40 text-2xl font-bold text-white/60">
                        ?
                      </span>
                    )}
                    <span className="text-xs font-semibold uppercase text-white/80">
                      {proximo?.rival ?? "A confirmar"}
                    </span>
                  </div>
                </div>

                {proximo ? (
                  <div className="flex justify-center">
                    <Countdown targetIso={partidoTargetIso(proximo.fecha, proximo.hora)} />
                  </div>
                ) : (
                  <p className="text-sm text-white/70">Todavía no hay fecha ni rival confirmados.</p>
                )}
              </div>
            </div>
          )}

          {proximo && (
            <div className="relative flex flex-wrap justify-center gap-x-6 gap-y-3 border-t border-white/10 px-6 py-5">
              <div className="flex flex-col items-center gap-1">
                <Calendar size={16} className="text-timba-gold-light" />
                <span className="text-xs text-white/80 first-letter:uppercase">{formatFechaLarga(proximo.fecha)}</span>
              </div>
              {proximo.hora && (
                <div className="flex flex-col items-center gap-1">
                  <Clock size={16} className="text-timba-gold-light" />
                  <span className="text-xs text-white/80">{proximo.hora.slice(0, 5)} hs</span>
                </div>
              )}
              <div className="flex flex-col items-center gap-1">
                <MapPin size={16} className="text-timba-gold-light" />
                <span className="text-xs text-white/80">Predio AFALP</span>
              </div>
            </div>
          )}

          <p className="relative border-t border-white/10 px-6 py-4 text-xs italic text-timba-blue">
            Redoblo la apuesta por este amor
          </p>
        </div>

        <div className={`${cardClass} order-3`}>
          <div className="mb-1 flex items-center justify-between">
            <p className={eyebrowClass}>Posiciones</p>
            <Link href="/posiciones" className={verMasClass}>
              Tabla completa
            </Link>
          </div>
          {torneo && (
            <p className="mb-3 text-xs text-black/50">
              {torneo.nombre}
              {!torneo.activo && " · Finalizado"}
            </p>
          )}
          {posiciones.length > 0 ? (
            <TablaPosiciones filas={posiciones} compacta />
          ) : (
            <p className="text-sm text-black/50">Todavía no hay tabla para el torneo actual.</p>
          )}
        </div>
      </div>

      <div className={`${cardClass} mt-6 grid grid-cols-3 gap-y-5 text-center lg:grid-cols-6`}>
        {numeros.map((n) => (
          <div key={n.etiqueta}>
            <p className="font-display text-3xl font-semibold tabular-nums text-timba-navy-dark">{n.valor}</p>
            <p className="mt-0.5 text-xs text-black/50">{n.etiqueta}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <RankingJugadores titulo="Goleadores históricos" jugadores={goleadoresHistoricos} valorDe={(j) => j.goles} cantidad={11} />
        <div className="flex flex-col gap-6">
          <RankingJugadores
            titulo="Goleadores del torneo"
            subtitulo={torneo?.nombre}
            jugadores={goleadoresTorneo}
            valorDe={(j) => j.goles}
          />
          <RankingJugadores
            titulo="Más veces figura"
            jugadores={goleadoresHistoricos}
            valorDe={(j) => j.jugadorDelPartido}
          />
        </div>
        {ultimaFormacion ? (
          <Link
            href={
              ultimaFormacion.partido.estado === "jugado"
                ? `/resultados/${ultimaFormacion.partido.id}`
                : "/formaciones"
            }
            className={`${cardClass} transition hover:border-timba-blue hover:shadow-md`}
          >
            <p className={eyebrowClass}>Última formación</p>
            <p className="mb-3 mt-1 text-xs text-black/50">
              {ultimaFormacion.esquema} · vs. {ultimaFormacion.partido.rival}
            </p>
            <div className="mx-auto max-w-[260px]">
              <Cancha
                esquema={ultimaFormacion.esquema}
                jugadorPorSlot={new Map(ultimaFormacion.titulares.map((t) => [t.slot, t.jugador]))}
              />
            </div>
          </Link>
        ) : (
          <div className={cardClass}>
            <p className={eyebrowClass}>Última formación</p>
            <p className="mt-3 text-sm text-black/50">Todavía no hay formaciones cargadas.</p>
          </div>
        )}
      </div>

      {siguientes.length > 0 && (
        <div className={`${cardClass} mt-6`}>
          <div className="mb-3 flex items-center justify-between">
            <p className={eyebrowClass}>Después se viene</p>
            <Link href="/fixture" className={verMasClass}>
              Ver calendario
            </Link>
          </div>
          <div className="divide-y divide-black/5">
            {siguientes.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-timba-navy-dark">vs. {p.rival}</p>
                <p className="text-xs text-black/50">
                  {formatFechaCorta(p.fecha)} {p.hora ? `· ${p.hora.slice(0, 5)} hs` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {porTorneo.length > 0 && (
        <div className={`${cardClass} mt-6`}>
          <div className="mb-3 flex items-center justify-between">
            <p className={eyebrowClass}>Torneo por torneo</p>
            <Link href="/estadisticas" className={verMasClass}>
              Ver estadísticas
            </Link>
          </div>
          <TablaBalances titulo="Torneo" filas={porTorneo} hrefDe={(f) => `/resultados?torneo=${f.clave}`} />
        </div>
      )}
    </div>
  );
}
