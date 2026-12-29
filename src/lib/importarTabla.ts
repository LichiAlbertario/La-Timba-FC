export interface FilaTablaImportada {
  equipo_nombre: string;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  puntos: number;
}

/**
 * Parsea una tabla pegada desde Excel: Equipo, PJ, PG, PE, PP, GF, GC, Pts.
 * Ignora el encabezado y calcula la diferencia de gol. Devuelve null si alguna fila esta mal.
 */
export function parsearTablaPosiciones(texto: string): FilaTablaImportada[] | null {
  const lineas = texto
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => l.split(/\t|;|,/).map((c) => c.trim()));
  if (lineas[0]?.[0]?.toLowerCase() === "equipo") lineas.shift();
  if (lineas.length === 0) return null;

  const filas: FilaTablaImportada[] = [];
  for (const [equipo_nombre, ...celdas] of lineas) {
    const numeros = celdas.filter(Boolean).map(Number);
    if (!equipo_nombre || numeros.length !== 7 || !numeros.every(Number.isInteger)) return null;
    const [pj, pg, pe, pp, gf, gc, puntos] = numeros;
    filas.push({ equipo_nombre, pj, pg, pe, pp, gf, gc, dg: gf - gc, puntos });
  }
  return filas;
}
