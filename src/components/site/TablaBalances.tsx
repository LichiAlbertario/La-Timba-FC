import Link from "next/link";
import type { BalanceAgrupado } from "@/lib/stats";
import { tableHeadClass } from "@/lib/site-ui";

/** Tabla PJ/PG/PE/PP/GF/GC/efectividad por torneo, por rival, etc. */
export function TablaBalances({
  titulo,
  filas,
  hrefDe,
}: {
  titulo: string;
  filas: BalanceAgrupado[];
  hrefDe?: (f: BalanceAgrupado) => string;
}) {
  const num = "px-2 py-2 text-center tabular-nums";
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full min-w-[400px] text-sm sm:min-w-[520px]">
        <thead>
          <tr className={tableHeadClass}>
            <th className="sticky left-0 z-10 bg-white py-2 pr-2">{titulo}</th>
            {["PJ", "PG", "PE", "PP", "GF", "GC", "Efect."].map((c) => (
              <th key={c} className="px-2 py-2 text-center">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.clave} className="border-t border-black/5 text-black/70">
              <td className="sticky left-0 z-10 min-w-36 bg-white py-2 pr-2 font-semibold text-timba-navy-dark">
                {hrefDe ? (
                  <Link href={hrefDe(f)} className="hover:underline">
                    {f.nombre}
                  </Link>
                ) : (
                  f.nombre
                )}
              </td>
              <td className={num}>{f.pj}</td>
              <td className={num}>{f.pg}</td>
              <td className={num}>{f.pe}</td>
              <td className={num}>{f.pp}</td>
              <td className={num}>{f.gf}</td>
              <td className={num}>{f.gc}</td>
              <td className={`${num} font-bold text-timba-navy-dark`}>{Math.round(f.efectividad)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
