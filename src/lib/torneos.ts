import { hoyArgentina } from "@/lib/format";
import type { Torneo } from "@/types/database";

/** Todavia no arranco: no tiene fecha de inicio o la fecha no llego. */
export function sinEmpezar(t: Torneo): boolean {
  return !t.fecha_inicio || t.fecha_inicio > hoyArgentina();
}

/** "Liga Pro Palomar - Serie A 2027" -> la liga por un lado y el torneo por otro. */
export function separarNombre(nombre: string): { liga: string | null; torneo: string } {
  const [primera, ...resto] = nombre.split(" - ");
  return resto.length > 0 ? { liga: primera, torneo: resto.join(" - ") } : { liga: null, torneo: nombre };
}
