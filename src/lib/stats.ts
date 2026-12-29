import type { EventoPartido, Jugador, Partido } from "@/types/database";
import { nombreCompleto } from "@/lib/format";

export type ResultadoPartido = "ganado" | "empatado" | "perdido";

/** Si hubo penales, manda la definicion: perder por penales cuenta como derrota. */
export function resultadoDe(p: Partido): ResultadoPartido {
  const diferencia =
    (p.goles_favor ?? 0) - (p.goles_contra ?? 0) || (p.penales_favor ?? 0) - (p.penales_contra ?? 0);
  if (diferencia > 0) return "ganado";
  if (diferencia < 0) return "perdido";
  return "empatado";
}

/** "3-5 por penales", o null si el partido no se definio asi. */
export function penalesDe(p: Partido): string | null {
  if (p.penales_favor == null || p.penales_contra == null) return null;
  return `${p.penales_favor}-${p.penales_contra} por penales`;
}

/** Letra y colores de cada resultado, iguales en todo el sitio. */
export const RESULTADO_UI: Record<ResultadoPartido, { letra: string; nombre: string; fondo: string; texto: string }> = {
  ganado: { letra: "G", nombre: "Victoria", fondo: "bg-emerald-500", texto: "text-emerald-600" },
  empatado: { letra: "E", nombre: "Empate", fondo: "bg-amber-400", texto: "text-amber-500" },
  perdido: { letra: "P", nombre: "Derrota", fondo: "bg-red-500", texto: "text-red-500" },
};

export function goleadoresDe(
  eventos: EventoPartido[],
  partidoId: string,
  jugadoresMap: Map<string, Jugador>,
): string[] {
  const conteo = new Map<string, number>();

  for (const e of eventos) {
    if (e.partido_id !== partidoId || e.tipo !== "gol") continue;
    conteo.set(e.jugador_id, (conteo.get(e.jugador_id) ?? 0) + 1);
  }

  return Array.from(conteo.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([jugadorId, cantidad]) => {
    const jugador = jugadoresMap.get(jugadorId);
    const nombre = jugador ? nombreCompleto(jugador) : "Jugador";
    return cantidad > 1 ? `${nombre} (${cantidad})` : nombre;
  });
}

export interface EstadisticasEquipo {
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  puntos: number;
  puntosPosibles: number;
  efectividad: number;
  promedioGF: number;
  promedioGC: number;
  vallasInvictas: number;
  rachaInvictaActual: number;
  mayorRachaInvicta: number;
  mayorRachaVictorias: number;
  porcentajeVictorias: number;
  porcentajeVallasInvictas: number;
}

/** Recibe partidos jugados ordenados del mas reciente al mas antiguo. */
export function estadisticasEquipoDe(partidosDesc: Partido[]): EstadisticasEquipo {
  let pg = 0;
  let pe = 0;
  let pp = 0;
  let gf = 0;
  let gc = 0;
  let vallasInvictas = 0;

  for (const p of partidosDesc) {
    const golesFavor = p.goles_favor ?? 0;
    const golesContra = p.goles_contra ?? 0;
    gf += golesFavor;
    gc += golesContra;
    if (golesContra === 0) vallasInvictas += 1;

    const r = resultadoDe(p);
    if (r === "ganado") pg += 1;
    else if (r === "empatado") pe += 1;
    else pp += 1;
  }

  const pj = partidosDesc.length;
  const puntos = pg * 3 + pe;
  const puntosPosibles = pj * 3;

  let rachaInvictaActual = 0;
  for (const p of partidosDesc) {
    if (resultadoDe(p) === "perdido") break;
    rachaInvictaActual += 1;
  }

  // Para las rachas record recorremos en orden cronologico (mas antiguo primero).
  let mayorRachaInvicta = 0;
  let mayorRachaVictorias = 0;
  let rachaInvictaIter = 0;
  let rachaVictoriasIter = 0;

  for (let i = partidosDesc.length - 1; i >= 0; i--) {
    const r = resultadoDe(partidosDesc[i]);

    rachaInvictaIter = r === "perdido" ? 0 : rachaInvictaIter + 1;
    mayorRachaInvicta = Math.max(mayorRachaInvicta, rachaInvictaIter);

    rachaVictoriasIter = r === "ganado" ? rachaVictoriasIter + 1 : 0;
    mayorRachaVictorias = Math.max(mayorRachaVictorias, rachaVictoriasIter);
  }

  return {
    pj,
    pg,
    pe,
    pp,
    gf,
    gc,
    dg: gf - gc,
    puntos,
    puntosPosibles,
    efectividad: puntosPosibles > 0 ? (puntos / puntosPosibles) * 100 : 0,
    promedioGF: pj > 0 ? gf / pj : 0,
    promedioGC: pj > 0 ? gc / pj : 0,
    vallasInvictas,
    rachaInvictaActual,
    mayorRachaInvicta,
    mayorRachaVictorias,
    porcentajeVictorias: pj > 0 ? (pg / pj) * 100 : 0,
    porcentajeVallasInvictas: pj > 0 ? (vallasInvictas / pj) * 100 : 0,
  };
}

export interface RecordsEquipo {
  mayorGoleadaFavor: Partido | null;
  peorDerrota: Partido | null;
  masGoles: Partido | null;
}

/** Records historicos del equipo. No importa el orden de `partidos`. */
export function recordsEquipoDe(partidos: Partido[]): RecordsEquipo {
  let mayorGoleadaFavor: Partido | null = null;
  let peorDerrota: Partido | null = null;
  let masGoles: Partido | null = null;

  for (const p of partidos) {
    const gf = p.goles_favor ?? 0;
    const gc = p.goles_contra ?? 0;
    const diff = gf - gc;
    const total = gf + gc;

    if (diff > 0) {
      const mejorDiff = mayorGoleadaFavor
        ? (mayorGoleadaFavor.goles_favor ?? 0) - (mayorGoleadaFavor.goles_contra ?? 0)
        : -Infinity;
      if (diff > mejorDiff) mayorGoleadaFavor = p;
    }

    if (diff < 0) {
      const peorDiff = peorDerrota
        ? (peorDerrota.goles_favor ?? 0) - (peorDerrota.goles_contra ?? 0)
        : Infinity;
      if (diff < peorDiff) peorDerrota = p;
    }

    const totalActual = masGoles ? (masGoles.goles_favor ?? 0) + (masGoles.goles_contra ?? 0) : -1;
    if (total > totalActual) masGoles = p;
  }

  return { mayorGoleadaFavor, peorDerrota, masGoles };
}

export function jugadorDelPartidoDe(
  eventos: EventoPartido[],
  partidoId: string,
  jugadoresMap: Map<string, Jugador>,
): string | null {
  const evento = eventos.find((e) => e.partido_id === partidoId && e.tipo === "mvp");
  if (!evento) return null;
  const jugador = jugadoresMap.get(evento.jugador_id);
  return jugador ? nombreCompleto(jugador) : null;
}

export interface BalanceAgrupado {
  clave: string;
  nombre: string;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  efectividad: number;
}

/** Agrupa partidos jugados y calcula el balance de cada grupo, en orden de aparicion. */
export function balancePorGrupo(
  partidos: Partido[],
  grupoDe: (p: Partido) => { clave: string; nombre: string } | null,
): BalanceAgrupado[] {
  const grupos = new Map<string, { nombre: string; partidos: Partido[] }>();
  for (const p of partidos) {
    const grupo = grupoDe(p);
    if (!grupo) continue;
    if (!grupos.has(grupo.clave)) grupos.set(grupo.clave, { nombre: grupo.nombre, partidos: [] });
    grupos.get(grupo.clave)!.partidos.push(p);
  }

  return Array.from(grupos.entries()).map(([clave, { nombre, partidos: ps }]) => {
    const { pj, pg, pe, pp, gf, gc, efectividad } = estadisticasEquipoDe(ps);
    return { clave, nombre, pj, pg, pe, pp, gf, gc, efectividad };
  });
}

export interface GoleadaIndividual {
  jugador: Jugador;
  partido: Partido;
  goles: number;
}

/** Mejores actuaciones goleadoras en un solo partido (2 goles o mas). */
export function goleadasIndividualesDe(
  eventos: EventoPartido[],
  partidos: Partido[],
  jugadoresMap: Map<string, Jugador>,
  cantidad = 5,
): GoleadaIndividual[] {
  const partidosMap = new Map(partidos.map((p) => [p.id, p]));
  const conteo = new Map<string, GoleadaIndividual>();

  for (const e of eventos) {
    if (e.tipo !== "gol") continue;
    const jugador = jugadoresMap.get(e.jugador_id);
    const partido = partidosMap.get(e.partido_id);
    if (!jugador || !partido) continue;
    const clave = `${e.partido_id}:${e.jugador_id}`;
    const fila = conteo.get(clave) ?? { jugador, partido, goles: 0 };
    fila.goles += 1;
    conteo.set(clave, fila);
  }

  return Array.from(conteo.values())
    .filter((f) => f.goles >= 2)
    .sort((a, b) => b.goles - a.goles || b.partido.fecha.localeCompare(a.partido.fecha))
    .slice(0, cantidad);
}
