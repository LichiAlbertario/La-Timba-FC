import Link from "next/link";
import { nombreCompleto } from "@/lib/format";
import { cardClass, eyebrowClass, rowLinkClass } from "@/lib/site-ui";
import type { EstadisticaJugador } from "@/types/database";

export function RankingJugadores({
  titulo,
  subtitulo,
  jugadores,
  valorDe,
  cantidad = 5,
}: {
  titulo: string;
  subtitulo?: string;
  jugadores: EstadisticaJugador[];
  valorDe: (j: EstadisticaJugador) => number;
  cantidad?: number;
}) {
  const ranking = jugadores
    .filter((j) => valorDe(j) > 0)
    .sort((a, b) => valorDe(b) - valorDe(a))
    .slice(0, cantidad);

  return (
    <div className={cardClass}>
      <p className={eyebrowClass}>{titulo}</p>
      {subtitulo && <p className="mt-1 text-xs text-black/50">{subtitulo}</p>}
      <div className="mt-2 flex flex-col divide-y divide-black/5">
        {ranking.map((j, i) => (
          <Link key={j.jugador_id} href={`/plantel/${j.jugador_id}`} className={rowLinkClass}>
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <span className="w-4 shrink-0 tabular-nums text-black/40">{i + 1}</span>
              <span className="truncate font-semibold text-timba-navy-dark">{nombreCompleto(j)}</span>
            </span>
            <span className="text-sm font-bold tabular-nums text-timba-navy-dark">{valorDe(j)}</span>
          </Link>
        ))}
        {ranking.length === 0 && <p className="py-2 text-sm text-black/50">Sin datos todavía.</p>}
      </div>
    </div>
  );
}
