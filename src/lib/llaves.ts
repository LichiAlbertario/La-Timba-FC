import type { Llave, RondaLlave } from "@/types/database";

export const RONDAS: { clave: RondaLlave; nombre: string; cruces: number }[] = [
  { clave: "octavos", nombre: "Octavos de final", cruces: 8 },
  { clave: "cuartos", nombre: "Cuartos de final", cruces: 4 },
  { clave: "semifinal", nombre: "Semifinales", cruces: 2 },
  { clave: "final", nombre: "Final", cruces: 1 },
];

/** Quien paso de ronda, o null si todavia no se sabe. */
function ganadorDe(l: Llave | undefined): "a" | "b" | null {
  if (!l) return null;
  const diferencia = (l.goles_a ?? 0) - (l.goles_b ?? 0) || (l.penales_a ?? 0) - (l.penales_b ?? 0);
  if (diferencia === 0) return l.ganador;
  return diferencia > 0 ? "a" : "b";
}

export interface CruceArmado {
  lugar: number;
  a: string | null;
  b: string | null;
  ganador: string | null;
  llave: Llave | undefined;
}

/**
 * Arma el cuadro completo desde la primera ronda cargada hasta la final. Lo que
 * falta queda en null, y el que gano un cruce pasa solo a la ronda siguiente.
 */
export function armarCuadro(llaves: Llave[]): { nombre: string; cruces: CruceArmado[] }[] {
  const desde = RONDAS.findIndex((r) => llaves.some((l) => l.ronda === r.clave));
  if (desde === -1) return [];

  let anterior: CruceArmado[] = [];
  return RONDAS.slice(desde).map(({ clave, nombre, cruces }) => {
    const armados = Array.from({ length: cruces }, (_, i): CruceArmado => {
      const llave = llaves.find((l) => l.ronda === clave && l.lugar === i + 1);
      const equipos = {
        a: llave?.equipo_a ?? anterior[i * 2]?.ganador ?? null,
        b: llave?.equipo_b ?? anterior[i * 2 + 1]?.ganador ?? null,
      };
      const paso = ganadorDe(llave);
      return { lugar: i + 1, ...equipos, ganador: paso && equipos[paso], llave };
    });
    anterior = armados;
    return { nombre, cruces: armados };
  });
}
