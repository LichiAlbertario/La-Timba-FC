import { getTablaPosiciones, getTorneos } from "@/lib/queries";
import { FiltroSelect } from "@/components/site/FiltroSelect";
import { PageHeader } from "@/components/site/PageHeader";
import { TablaPosiciones } from "@/components/site/TablaPosiciones";
import { cardClass } from "@/lib/site-ui";

export const metadata = { title: "Posiciones · La Timba FC" };

function formatActualizado(iso: string) {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(new Date(iso));
}

export default async function PosicionesPage({
  searchParams,
}: {
  searchParams: Promise<{ torneo?: string }>;
}) {
  const { torneo: torneoId } = await searchParams;
  const torneos = await getTorneos();
  const torneo = torneos.find((t) => t.id === torneoId) ?? torneos.find((t) => t.activo) ?? torneos[0];

  const guardadas = torneo ? await getTablaPosiciones(torneo.id) : [];
  // Una tabla terminada con todo en cero no es real: quedo guardada antes de que arranque el torneo.
  const filas = torneo?.activo || guardadas.some((f) => f.pj > 0) ? guardadas : [];

  const zonas = Map.groupBy(filas, (f) => f.zona_nombre ?? "General");
  const ultimaActualizacion = filas
    .map((f) => f.actualizado_en)
    .sort()
    .at(-1);

  return (
    <div>
      <PageHeader
        eyebrow={torneo?.nombre}
        title="Posiciones"
        meta={
          ultimaActualizacion
            ? `Actualizada el ${formatActualizado(ultimaActualizacion)} hs`
            : undefined
        }
        action={
          torneo && (
            <FiltroSelect
              param="torneo"
              etiqueta="Torneo"
              valor={torneo.id}
              opciones={torneos.map((t) => ({ valor: t.id, texto: t.activo ? `${t.nombre} (actual)` : t.nombre }))}
            />
          )
        }
      />

      {filas.length === 0 ? (
        <div className={cardClass}>
          <p className="text-sm text-black/50">
            {torneo?.activo
              ? "Todavía no hay tabla de posiciones. Se actualiza automáticamente desde la liga."
              : "No hay tabla de posiciones cargada para este torneo."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {Array.from(zonas, ([zona, filasZona]) => (
            <div key={zona} className={`${cardClass} overflow-x-auto max-sm:px-4`}>
              {zonas.size > 1 && (
                <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">{zona}</p>
              )}
              <TablaPosiciones filas={filasZona} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
