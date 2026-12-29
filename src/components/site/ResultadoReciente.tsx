import Link from "next/link";
import { abreviarRival, formatFechaCorta } from "@/lib/format";
import { penalesDe, RESULTADO_UI, resultadoDe } from "@/lib/stats";
import type { Partido } from "@/types/database";

/** Circulo G/E/P: al apoyarse muestra el partido, al tocarlo lleva a su pagina. */
export function ResultadoReciente({ partido, torneoNombre }: { partido: Partido; torneoNombre?: string }) {
  const ui = RESULTADO_UI[resultadoDe(partido)];
  const marcador = `${partido.goles_favor ?? 0}-${partido.goles_contra ?? 0}`;

  return (
    <Link
      href={`/resultados/${partido.id}`}
      aria-label={`${ui.nombre} ${marcador} contra ${partido.rival}`}
      className="group relative flex min-w-0 flex-col items-center gap-1"
    >
      <span
        className={`flex aspect-square w-10 max-w-full items-center justify-center rounded-full text-sm font-bold text-white transition-transform group-hover:scale-110 ${ui.fondo}`}
      >
        {ui.letra}
      </span>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-black/50">
        {abreviarRival(partido.rival)}
      </span>
      <span className="text-[10px] tabular-nums text-black/50">{marcador}</span>

      <span className="pointer-events-none absolute bottom-full hidden sm:block left-1/2 z-10 mb-2 w-44 -translate-x-1/2 rounded-xl bg-timba-navy-dark px-3 py-2 text-left text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="block truncate text-xs font-semibold">vs. {partido.rival}</span>
        <span className="block text-[11px] text-white/70">{formatFechaCorta(partido.fecha)}</span>
        <span className="block text-[11px] text-white/70">
          {marcador} · {ui.nombre}
          {penalesDe(partido) && ` ${penalesDe(partido)}`}
        </span>
        {torneoNombre && <span className="block truncate text-[11px] text-white/50">{torneoNombre}</span>}
      </span>
    </Link>
  );
}
