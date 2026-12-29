import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Partido, Torneo } from "@/types/database";
import { createPartido } from "./actions";
import { Aviso } from "@/components/admin/Aviso";
import { Desplegable } from "@/components/admin/Desplegable";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { cardClass, inputClass, labelClass, linkButtonClass } from "@/lib/admin-ui";

const estadoLabel: Record<Partido["estado"], string> = {
  programado: "Programado",
  jugado: "Jugado",
  suspendido: "Suspendido",
};

export default async function PartidosPage({
  searchParams,
}: {
  searchParams: Promise<{ importados?: string; aviso?: string }>;
}) {
  const { importados, aviso } = await searchParams;
  const supabase = await createClient();
  const [{ data: partidos }, { data: torneos }] = await Promise.all([
    supabase
      .from("partidos")
      .select("*")
      .order("fecha", { ascending: false })
      .order("hora", { ascending: false, nullsFirst: false }),
    supabase.from("torneos").select("*").order("fecha_inicio", { ascending: false }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-timba-navy-dark">Partidos</h1>
        <Link href="/admin/partidos/importar" className={linkButtonClass}>
          Importar desde Excel
        </Link>
      </div>

      <Aviso codigo={aviso} />
      {importados && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Se importaron {importados} {importados === "1" ? "partido" : "partidos"} correctamente.
        </p>
      )}

      <Desplegable titulo="+ Nuevo partido" abierto={aviso === "partido-error"}>
        <form action={createPartido} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="torneo_id">Torneo</label>
            <select id="torneo_id" name="torneo_id" className={inputClass}>
              <option value="">Sin torneo</option>
              {(torneos as Torneo[] | null)?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="fecha">Fecha</label>
              <input id="fecha" name="fecha" type="date" required className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="hora">Hora</label>
              <input id="hora" name="hora" type="time" className={inputClass} />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="rival">Rival</label>
            <input id="rival" name="rival" required className={inputClass} />
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="condicion">Condición</label>
            <select id="condicion" name="condicion" className={inputClass}>
              <option value="local">Local</option>
              <option value="visitante">Visitante</option>
            </select>
          </div>

          <SubmitButton>Crear partido</SubmitButton>
        </form>
      </Desplegable>

      <div className="flex flex-col gap-3">
        {(partidos as Partido[] | null)?.map((p) => (
          <Link
            key={p.id}
            href={`/admin/partidos/${p.id}`}
            className={`${cardClass} group flex items-center justify-between gap-3 transition hover:border-timba-blue hover:shadow-md`}
          >
            <div>
              <p className="font-semibold text-timba-navy-dark transition-colors group-hover:font-bold group-hover:text-timba-navy">
                vs {p.rival}{" "}
                <span className="text-sm font-normal text-black/50">
                  ({p.condicion === "local" ? "L" : "V"})
                </span>
              </p>
              <p className="text-sm text-black/50">
                {p.fecha} {p.hora ?? ""} ·{" "}
                {p.estado === "jugado"
                  ? `${p.goles_favor ?? 0} - ${p.goles_contra ?? 0}`
                  : estadoLabel[p.estado]}
              </p>
            </div>
            <span className={linkButtonClass}>Editar</span>
          </Link>
        ))}
        {partidos?.length === 0 && (
          <p className="text-sm text-black/50">Todavía no cargaste ningún partido.</p>
        )}
      </div>
    </div>
  );
}
