import { Trophy } from "lucide-react";
import { EscudoRival } from "@/components/site/EscudoRival";
import { buscarEscudoRival } from "@/lib/escudos-rivales";
import { armarCuadro, type CruceArmado } from "@/lib/llaves";
import { esLaTimba } from "@/lib/posiciones";
import { eyebrowClass } from "@/lib/site-ui";
import type { Llave } from "@/types/database";

function Equipo({
  nombre,
  goles,
  penales,
  gano,
  escudos,
}: {
  nombre: string | null;
  goles?: number | null;
  penales?: number | null;
  gano: boolean;
  escudos: Map<string, string>;
}) {
  if (!nombre) return <p className="flex h-10 items-center px-3 text-sm text-black/40">A confirmar</p>;
  return (
    <div
      className={`flex h-10 items-center gap-2 px-3 text-sm ${esLaTimba(nombre) ? "bg-timba-navy/[0.06]" : ""} ${
        gano ? "font-bold text-timba-navy-dark" : "text-black/60"
      }`}
    >
      <EscudoRival nombre={nombre} escudoUrl={buscarEscudoRival(escudos, nombre)} size={22} />
      <span className="min-w-0 flex-1 truncate">{nombre}</span>
      {gano && <span className="sr-only">(ganador)</span>}
      {goles != null && (
        <span className="tabular-nums">
          {goles}
          {penales != null && <span className="ml-1 text-xs font-medium">({penales})</span>}
        </span>
      )}
    </div>
  );
}

function Cruce({ cruce, escudos }: { cruce: CruceArmado; escudos: Map<string, string> }) {
  const { a, b, ganador, llave } = cruce;
  return (
    <div className="w-full divide-y divide-black/[0.06] overflow-hidden rounded-xl border border-black/10 bg-white">
      <Equipo
        nombre={a}
        goles={llave?.goles_a}
        penales={llave?.penales_a}
        gano={a !== null && a === ganador}
        escudos={escudos}
      />
      <Equipo
        nombre={b}
        goles={llave?.goles_b}
        penales={llave?.penales_b}
        gano={b !== null && b === ganador}
        escudos={escudos}
      />
    </div>
  );
}

/** Cuadro de eliminacion directa: una columna por ronda, unidas por lineas. */
export function CuadroLlaves({ llaves, escudos }: { llaves: Llave[]; escudos: Map<string, string> }) {
  const rondas = armarCuadro(llaves);
  const campeon = rondas.at(-1)?.cruces[0].ganador;
  return (
    <div>
      {campeon && (
        <p className="mb-4 flex items-center gap-2 text-sm text-timba-navy-dark">
          <Trophy size={18} className="shrink-0 text-timba-gold" />
          <span>
            Campeón: <strong>{campeon}</strong>
          </span>
        </p>
      )}
      <div className="-mx-2 overflow-x-auto px-2 pb-2">
        <div className="flex min-w-max gap-6 md:min-w-0">
          {rondas.map((ronda, r) => (
            <section key={ronda.nombre} className="flex w-52 shrink-0 flex-col md:w-auto md:min-w-0 md:flex-1">
              <h3 className={`${eyebrowClass} mb-2`}>{ronda.nombre}</h3>
              <div className="flex flex-1 flex-col">
                {ronda.cruces.map((cruce, i) => cruce.peso > 0 && (
                  <div
                    key={cruce.lugar}
                    className="relative flex flex-1 items-center py-2"
                    style={{ flexGrow: cruce.peso }}
                  >
                    {r > 0 && <span aria-hidden className="absolute -left-3 top-1/2 w-3 border-t border-black/15" />}
                    <Cruce cruce={cruce} escudos={escudos} />
                    {r < rondas.length - 1 && (
                      <span
                        aria-hidden
                        className={`absolute -right-3 w-3 border-black/15 ${
                          // Si el rival entro directo a la ronda siguiente no hay con quien unirse: va una linea recta.
                          ronda.cruces[i % 2 === 0 ? i + 1 : i - 1].peso === 0
                            ? "top-1/2 border-t"
                            : `h-1/2 border-r ${i % 2 === 0 ? "top-1/2 border-t" : "bottom-1/2 border-b"}`
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      {llaves.some((l) => l.penales_a != null) && (
        <p className="mt-2 text-xs text-black/50">Entre paréntesis, los penales.</p>
      )}
    </div>
  );
}
