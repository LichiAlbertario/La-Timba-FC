import { createPublicClient } from "@/lib/supabase/publico";
import { hoyArgentina } from "@/lib/format";
import type {
  CamisetaEscudo,
  EstadisticaJugador,
  EventoPartido,
  Formacion,
  InstagramPost,
  Jugador,
  Llave,
  Partido,
  Premio,
  Rival,
  TablaPosicionFila,
  Torneo,
} from "@/types/database";

/** Un id mal escrito en la URL es un "no encontrado", no un error de la base. */
const esUuid = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

function masRecientePrimero(a: Partido, b: Partido): number {
  return b.fecha.localeCompare(a.fecha) || (b.hora ?? "").localeCompare(a.hora ?? "");
}

export async function getTorneos(): Promise<Torneo[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("torneos")
    .select("*")
    .order("fecha_inicio", { ascending: false })
    .throwOnError();
  return data ?? [];
}

export async function getProximoPartido(
  torneoId?: string | null,
): Promise<Partido | null> {
  const supabase = createPublicClient();
  const hoy = hoyArgentina();
  let query = supabase
    .from("partidos")
    .select("*")
    .eq("estado", "programado")
    .gte("fecha", hoy)
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true })
    .limit(1);

  if (torneoId) query = query.eq("torneo_id", torneoId);

  const { data } = await query.maybeSingle().throwOnError();
  return data;
}

export async function getFixture(torneoId?: string | null): Promise<Partido[]> {
  const supabase = createPublicClient();
  const hoy = hoyArgentina();
  let query = supabase
    .from("partidos")
    .select("*")
    .eq("estado", "programado")
    .gte("fecha", hoy)
    .order("fecha", { ascending: true })
    .order("hora", { ascending: true });

  if (torneoId) query = query.eq("torneo_id", torneoId);

  const { data } = await query.throwOnError();
  return data ?? [];
}

export async function getResultados(torneoId?: string | null): Promise<Partido[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("partidos")
    .select("*")
    .eq("estado", "jugado")
    .order("fecha", { ascending: false })
    .order("hora", { ascending: false, nullsFirst: false });

  if (torneoId) query = query.eq("torneo_id", torneoId);

  const { data } = await query.throwOnError();
  return data ?? [];
}

export async function getPartidoPorId(id: string): Promise<Partido | null> {
  if (!esUuid(id)) return null;
  const supabase = createPublicClient();
  const { data } = await supabase.from("partidos").select("*").eq("id", id).maybeSingle<Partido>().throwOnError();
  return data;
}

export async function getUltimoResultado(
  torneoId?: string | null,
): Promise<Partido | null> {
  const resultados = await getResultados(torneoId);
  return resultados[0] ?? null;
}

export async function getEventosPorPartidos(
  partidoIds: string[],
): Promise<EventoPartido[]> {
  if (partidoIds.length === 0) return [];
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("eventos_partido")
    .select("*")
    .in("partido_id", partidoIds)
    .throwOnError();
  return data ?? [];
}

export async function getJugadores(soloActivos = true): Promise<Jugador[]> {
  const supabase = createPublicClient();
  let query = supabase.from("jugadores").select("*").order("numero", {
    ascending: true,
    nullsFirst: false,
  });
  if (soloActivos) query = query.eq("activo", true);
  const { data } = await query.throwOnError();
  return data ?? [];
}

export async function getJugadorPorId(id: string): Promise<Jugador | null> {
  if (!esUuid(id)) return null;
  const supabase = createPublicClient();
  const { data } = await supabase.from("jugadores").select("*").eq("id", id).maybeSingle<Jugador>().throwOnError();
  return data;
}

export interface DetallePartidoJugador {
  partido: Partido;
  goles: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  jugadorDelPartido: boolean;
}

export interface EstadisticasDeJugador {
  partidosJugados: number;
  goles: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  jugadorDelPartido: number;
  detalle: DetallePartidoJugador[];
}

export async function getEstadisticasDeJugador(jugadorId: string): Promise<EstadisticasDeJugador> {
  const supabase = createPublicClient();

  const [{ data: eventos }, { data: formacionesJugador }] = await Promise.all([
    supabase.from("eventos_partido").select("*, partido:partidos(*)").eq("jugador_id", jugadorId).throwOnError(),
    supabase
      .from("formacion_jugadores")
      .select("formacion:formaciones(partido_id)")
      .eq("jugador_id", jugadorId)
      .throwOnError(),
  ]);

  const eventosTyped = (eventos ?? []) as unknown as (EventoPartido & { partido: Partido | null })[];

  const partidosPorId = new Map<string, Partido>();
  for (const e of eventosTyped) {
    if (e.partido && e.partido.estado === "jugado") partidosPorId.set(e.partido.id, e.partido);
  }

  const formacionesTyped = (formacionesJugador ?? []) as unknown as {
    formacion: { partido_id: string } | null;
  }[];
  const idsDeFormacion = formacionesTyped
    .map((f) => f.formacion?.partido_id)
    .filter((id): id is string => Boolean(id));

  if (idsDeFormacion.length > 0) {
    const { data: partidosDeFormacion } = await supabase
      .from("partidos")
      .select("*")
      .in("id", idsDeFormacion)
      .eq("estado", "jugado")
      .throwOnError();
    for (const p of partidosDeFormacion ?? []) partidosPorId.set(p.id, p);
  }

  const detalle: DetallePartidoJugador[] = Array.from(partidosPorId.values())
    .sort(masRecientePrimero)
    .map((partido) => {
      const eventosPartido = eventosTyped.filter((e) => e.partido_id === partido.id);
      return {
        partido,
        goles: eventosPartido.filter((e) => e.tipo === "gol").length,
        asistencias: eventosPartido.filter((e) => e.tipo === "asistencia").length,
        amarillas: eventosPartido.filter((e) => e.tipo === "amarilla").length,
        rojas: eventosPartido.filter((e) => e.tipo === "roja").length,
        jugadorDelPartido: eventosPartido.some((e) => e.tipo === "mvp"),
      };
    });

  return {
    partidosJugados: partidosPorId.size,
    goles: eventosTyped.filter((e) => e.tipo === "gol").length,
    asistencias: eventosTyped.filter((e) => e.tipo === "asistencia").length,
    amarillas: eventosTyped.filter((e) => e.tipo === "amarilla").length,
    rojas: eventosTyped.filter((e) => e.tipo === "roja").length,
    jugadorDelPartido: eventosTyped.filter((e) => e.tipo === "mvp").length,
    detalle,
  };
}

export async function getTablaPosiciones(
  torneoId?: string | null,
): Promise<TablaPosicionFila[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("tabla_posiciones")
    .select("*")
    .order("zona_nombre", { ascending: true })
    .order("puntos", { ascending: false })
    .order("dg", { ascending: false })
    .order("gf", { ascending: false });

  if (torneoId) query = query.eq("torneo_id", torneoId);

  const { data } = await query.throwOnError();
  return data ?? [];
}

export async function getLlaves(): Promise<Llave[]> {
  const supabase = createPublicClient();
  const { data } = await supabase.from("llaves").select("*").order("lugar", { ascending: true }).throwOnError();
  return data ?? [];
}

export async function getPremios(): Promise<Premio[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("premios")
    .select("id, torneo_id, premio, jugador:jugadores(id, nombre, apellido)")
    .order("created_at", { ascending: true })
    .returns<Premio[]>()
    .throwOnError();
  return data ?? [];
}

export async function getEstadisticasJugadores(
  torneoId?: string | null,
): Promise<EstadisticaJugador[]> {
  const supabase = createPublicClient();

  let partidosQuery = supabase.from("partidos").select("id").eq("estado", "jugado");
  if (torneoId) partidosQuery = partidosQuery.eq("torneo_id", torneoId);
  const { data: partidos } = await partidosQuery.throwOnError();
  const partidoIds = (partidos ?? []).map((p) => p.id);
  const partidoIdsSet = new Set(partidoIds);

  const [{ data: jugadores }, eventos, { data: formacionFilas }] = await Promise.all([
    supabase.from("jugadores").select("*").order("numero", { ascending: true }).throwOnError(),
    getEventosPorPartidos(partidoIds),
    supabase.from("formacion_jugadores").select("jugador_id, formacion:formaciones(partido_id)").throwOnError(),
  ]);

  const base = new Map<string, EstadisticaJugador>();
  for (const j of jugadores ?? []) {
    base.set(j.id, {
      jugador_id: j.id,
      nombre: j.nombre,
      apellido: j.apellido,
      apodo: j.apodo,
      numero: j.numero,
      foto_url: j.foto_url,
      goles: 0,
      asistencias: 0,
      amarillas: 0,
      rojas: 0,
      jugadorDelPartido: 0,
      partidosJugados: 0,
      promedioGoles: 0,
    });
  }

  // Partidos jugados por jugador: union de partidos con algun evento del
  // jugador y partidos donde figura en una formacion (titular o suplente).
  const partidosPorJugador = new Map<string, Set<string>>();
  const marcarPartido = (jugadorId: string, partidoId: string) => {
    if (!partidosPorJugador.has(jugadorId)) partidosPorJugador.set(jugadorId, new Set());
    partidosPorJugador.get(jugadorId)!.add(partidoId);
  };

  for (const e of eventos) {
    const fila = base.get(e.jugador_id);
    if (!fila) continue;
    if (e.tipo === "gol") fila.goles += 1;
    else if (e.tipo === "asistencia") fila.asistencias += 1;
    else if (e.tipo === "amarilla") fila.amarillas += 1;
    else if (e.tipo === "roja") fila.rojas += 1;
    else if (e.tipo === "mvp") fila.jugadorDelPartido += 1;

    if (partidoIdsSet.has(e.partido_id)) marcarPartido(e.jugador_id, e.partido_id);
  }

  const formacionTyped = (formacionFilas ?? []) as unknown as {
    jugador_id: string;
    formacion: { partido_id: string } | null;
  }[];
  for (const f of formacionTyped) {
    const partidoId = f.formacion?.partido_id;
    if (partidoId && partidoIdsSet.has(partidoId)) marcarPartido(f.jugador_id, partidoId);
  }

  for (const fila of base.values()) {
    fila.partidosJugados = partidosPorJugador.get(fila.jugador_id)?.size ?? 0;
    fila.promedioGoles = fila.partidosJugados > 0 ? fila.goles / fila.partidosJugados : 0;
  }

  return Array.from(base.values()).sort(
    (a, b) => b.goles - a.goles || b.asistencias - a.asistencias,
  );
}

export interface FormacionConPartido {
  id: string;
  esquema: string;
  partido: Partido;
  titulares: { slot: string; jugador: Jugador }[];
}

/** Formaciones con al menos un titular cargado, de la mas reciente a la mas antigua. */
export async function getFormaciones(torneoId?: string | null): Promise<FormacionConPartido[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("formaciones")
    .select("id, esquema, partido:partidos(*), jugadores:formacion_jugadores(posicion_slot, titular, jugador:jugadores(*))")
    .throwOnError();

  const filas = (data ?? []) as unknown as {
    id: string;
    esquema: string;
    partido: Partido | null;
    jugadores: { posicion_slot: string; titular: boolean; jugador: Jugador | null }[];
  }[];

  return filas
    .flatMap(({ id, esquema, partido, jugadores }) => {
      const titulares = jugadores.flatMap((f) =>
        f.titular && f.jugador ? [{ slot: f.posicion_slot, jugador: f.jugador }] : [],
      );
      if (!partido || titulares.length === 0) return [];
      if (torneoId && partido.torneo_id !== torneoId) return [];
      return [{ id, esquema, partido, titulares }];
    })
    .sort((a, b) => masRecientePrimero(a.partido, b.partido));
}

export async function getFormacionDePartido(partidoId: string): Promise<{
  formacion: Formacion | null;
  titulares: { slot: string; jugador: Jugador }[];
  suplentes: Jugador[];
}> {
  const supabase = createPublicClient();
  const { data: formacion } = await supabase
    .from("formaciones")
    .select("*")
    .eq("partido_id", partidoId)
    .maybeSingle<Formacion>()
    .throwOnError();

  if (!formacion) return { formacion: null, titulares: [], suplentes: [] };

  const { data: filas } = await supabase
    .from("formacion_jugadores")
    .select("posicion_slot, titular, jugador:jugadores(*)")
    .eq("formacion_id", formacion.id)
    .throwOnError();

  const filasTyped = (filas ?? []) as unknown as {
    posicion_slot: string;
    titular: boolean;
    jugador: Jugador | null;
  }[];

  return {
    formacion,
    titulares: filasTyped
      .filter((f) => f.titular && f.jugador)
      .map((f) => ({ slot: f.posicion_slot, jugador: f.jugador as Jugador })),
    suplentes: filasTyped.filter((f) => !f.titular && f.jugador).map((f) => f.jugador as Jugador),
  };
}

export async function getRivales(): Promise<Rival[]> {
  const supabase = createPublicClient();
  const { data } = await supabase.from("rivales").select("*").order("nombre", { ascending: true }).throwOnError();
  return data ?? [];
}

export async function getCamisetasEscudos(): Promise<CamisetaEscudo[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("camisetas_escudos")
    .select("*")
    .order("orden", { ascending: true })
    .throwOnError();
  return data ?? [];
}

export async function getInstagramPosts(): Promise<InstagramPost[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("instagram_posts")
    .select("*")
    .order("fecha", { ascending: false })
    .throwOnError();
  return data ?? [];
}
