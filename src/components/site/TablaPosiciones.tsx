import { EscudoRival } from "@/components/site/EscudoRival";
import { esLaTimba } from "@/lib/posiciones";
import { highlightRowClass, tableHeadClass } from "@/lib/site-ui";
import type { TablaPosicionFila } from "@/types/database";

const COLUMNAS = [
  { key: "pj", titulo: "PJ" },
  { key: "pg", titulo: "PG" },
  { key: "pe", titulo: "PE" },
  { key: "pp", titulo: "PP" },
  { key: "gf", titulo: "GF" },
  { key: "gc", titulo: "GC" },
  { key: "dg", titulo: "DG" },
] as const;

/** `compacta` deja solo PJ, DG y puntos, para que entre en una tarjeta. */
export function TablaPosiciones({ filas, compacta = false }: { filas: TablaPosicionFila[]; compacta?: boolean }) {
  // Las tablas cargadas a mano pueden venir incompletas (sin goles, o solo con partidos y puntos):
  // una columna que no se conoce esta en cero para todos y no se muestra.
  const sinDato = (...claves: (typeof COLUMNAS)[number]["key"][]) =>
    filas.every((f) => claves.every((clave) => f[clave] === 0));
  const conPartidos = !sinDato("pj");
  const ocultas = new Set<string>([
    ...(conPartidos && sinDato("pg", "pe", "pp") ? ["pg", "pe", "pp"] : []),
    ...(conPartidos && sinDato("gf", "gc") ? ["gf", "gc"] : []),
    ...(conPartidos && sinDato("gf", "gc", "dg") ? ["dg"] : []),
  ]);
  const columnas = COLUMNAS.filter((c) => !ocultas.has(c.key) && (!compacta || c.key === "pj" || c.key === "dg"));
  const celda = compacta ? "px-1.5 py-1.5" : "px-1 py-2 sm:px-2";
  // Con tres columnas angostas no entra todo: se prioriza el nombre del equipo.
  // En el celular la tabla completa deja GF y GC afuera (esta la diferencia) para que se vean los puntos.
  const ocultaEn = (key: string) =>
    compacta ? "lg:max-xl:hidden" : key === "gf" || key === "gc" ? "max-sm:hidden" : "";

  return (
    <table className={`w-full text-sm ${compacta ? "" : "max-sm:text-[13px] sm:min-w-[560px]"}`}>
      <thead>
        <tr className={tableHeadClass}>
          <th className={celda}>#</th>
          <th className={celda}>Equipo</th>
          {columnas.map((c) => (
            <th key={c.key} className={`${celda} ${ocultaEn(c.key)} text-center`}>
              {c.titulo}
            </th>
          ))}
          <th className={`${celda} text-center`}>Pts</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f, i) => (
          <tr
            key={f.id}
            className={`border-t border-black/5 ${esLaTimba(f.equipo_nombre) ? highlightRowClass : "text-black/70"}`}
          >
            <td className={`${celda} tabular-nums`}>{i + 1}</td>
            <td className={`${celda} ${compacta ? "w-full max-w-0" : "max-sm:w-full max-sm:max-w-0"}`}>
              <span className="flex items-center gap-2">
                <EscudoRival nombre={f.equipo_nombre} escudoUrl={f.escudo_url} size={compacta ? 20 : 26} />
                <span className={compacta ? "truncate" : "max-sm:truncate"}>{f.equipo_nombre}</span>
              </span>
            </td>
            {columnas.map((c) => (
              <td key={c.key} className={`${celda} ${ocultaEn(c.key)} text-center tabular-nums`}>
                {f[c.key]}
              </td>
            ))}
            <td className={`${celda} text-center font-bold tabular-nums`}>{f.puntos}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
