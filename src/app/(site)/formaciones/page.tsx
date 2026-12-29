import Link from "next/link";
import { getFormaciones, getTorneos } from "@/lib/queries";
import { PageHeader } from "@/components/site/PageHeader";
import { Cancha } from "@/components/site/Cancha";
import { FiltroSelect } from "@/components/site/FiltroSelect";
import { TorneoFilter } from "@/components/site/TorneoFilter";
import { cardClass, eyebrowClass } from "@/lib/site-ui";
import { formatFechaCorta } from "@/lib/format";
import { MODALIDADES, modalidadDe } from "@/lib/formacion";

export const metadata = { title: "Formaciones · La Timba FC" };

export default async function FormacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ torneo?: string; modalidad?: string }>;
}) {
  const { torneo: torneoId = "", modalidad = "" } = await searchParams;
  const [torneos, todas] = await Promise.all([getTorneos(), getFormaciones(torneoId)]);
  const formaciones = todas.filter((f) => !modalidad || modalidadDe(f.esquema) === modalidad);
  const nombreTorneo = new Map(torneos.map((t) => [t.id, t.nombre]));

  return (
    <div>
      <PageHeader eyebrow={nombreTorneo.get(torneoId) ?? "Todos los torneos"} title="Formaciones" />

      <div className="mb-6 flex flex-col gap-2 md:flex-row md:flex-wrap">
        <TorneoFilter torneos={torneos} seleccionado={torneoId} />
        <FiltroSelect
          param="modalidad"
          etiqueta="Modalidad"
          valor={modalidad}
          opciones={[
            { valor: "", texto: "Fútbol 8 y 11" },
            { valor: "f8", texto: MODALIDADES.f8.nombre },
            { valor: "f11", texto: MODALIDADES.f11.nombre },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {formaciones.map(({ id, esquema, partido, titulares }) => {
          const modalidadPartido = modalidadDe(esquema);
          const jugado = partido.estado === "jugado";
          const contenido = (
            <>
              <p className={eyebrowClass}>
                {[esquema, modalidadPartido && MODALIDADES[modalidadPartido].nombre].filter(Boolean).join(" · ")}
              </p>
              <p className="font-display text-lg font-semibold uppercase tracking-tight text-timba-navy-dark">
                vs. {partido.rival}
              </p>
              <p className="mb-3 text-sm text-black/50">
                {formatFechaCorta(partido.fecha)}
                {jugado && ` · ${partido.goles_favor ?? 0}-${partido.goles_contra ?? 0}`}
              </p>
              <Cancha esquema={esquema} jugadorPorSlot={new Map(titulares.map((t) => [t.slot, t.jugador]))} />
            </>
          );

          return jugado ? (
            <Link
              key={id}
              href={`/resultados/${partido.id}`}
              className={`${cardClass} transition hover:border-timba-blue hover:shadow-md`}
            >
              {contenido}
            </Link>
          ) : (
            <div key={id} className={cardClass}>
              {contenido}
            </div>
          );
        })}
        {formaciones.length === 0 && (
          <p className="col-span-full text-sm text-black/50">
            {torneoId || modalidad
              ? "No hay formaciones cargadas con esos filtros."
              : "Todavía no hay formaciones cargadas."}
          </p>
        )}
      </div>
    </div>
  );
}
