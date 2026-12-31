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
  /** Cuantos cruces de la primera ronda desembocan en este. En 0 no se jugo: alguien entro directo mas adelante. */
  peso: number;
}

/**
 * Arma el cuadro completo desde la primera ronda cargada hasta la final. Lo que
 * falta queda en null, y el que gano un cruce pasa solo a la ronda siguiente.
 */
export function armarCuadro(llaves: Llave[]): { nombre: string; cruces: CruceArmado[] }[] {
  const desde = RONDAS.findIndex((r) => llaves.some((l) => l.ronda === r.clave));
  if (desde === -1) return [];

  let anterior: CruceArmado[] = [];
  const rondas = RONDAS.slice(desde).map(({ clave, nombre, cruces }) => {
    const armados = Array.from({ length: cruces }, (_, i): CruceArmado => {
      const llave = llaves.find((l) => l.ronda === clave && l.lugar === i + 1);
      const equipos = {
        a: llave?.equipo_a ?? anterior[i * 2]?.ganador ?? null,
        b: llave?.equipo_b ?? anterior[i * 2 + 1]?.ganador ?? null,
      };
      const paso = ganadorDe(llave);
      return { lugar: i + 1, ...equipos, ganador: paso && equipos[paso], llave, peso: 1 };
    });
    anterior = armados;
    return { nombre, cruces: armados };
  });

  // De la final hacia atras: si a un cruce le cargaron un equipo a mano y el cruce del que
  // tendria que salir esta vacio, ese equipo entro directo y las rondas previas no existieron.
  for (let r = rondas.length - 2; r >= 0; r--) {
    rondas[r].cruces.forEach((cruce, i) => {
      const siguiente = rondas[r + 1].cruces[Math.floor(i / 2)];
      const entroDirecto = i % 2 === 0 ? siguiente.llave?.equipo_a : siguiente.llave?.equipo_b;
      if (siguiente.peso === 0 || (entroDirecto && !cruce.llave && !cruce.a && !cruce.b)) cruce.peso = 0;
    });
  }
  // Y de la primera ronda hacia adelante, cuanto lugar ocupa cada cruce en el cuadro.
  for (let r = 1; r < rondas.length; r++) {
    const previos = rondas[r - 1].cruces;
    rondas[r].cruces.forEach((cruce, i) => {
      if (cruce.peso > 0) cruce.peso = previos[i * 2].peso + previos[i * 2 + 1].peso || 1;
    });
  }
  return rondas;
}
