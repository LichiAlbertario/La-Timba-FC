import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Torneo } from "@/types/database";
import { guardarTabla, updateTorneo } from "../actions";
import { Aviso } from "@/components/admin/Aviso";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { cardClass, inputClass, labelClass } from "@/lib/admin-ui";

export default async function EditarTorneoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aviso?: string }>;
}) {
  const { id } = await params;
  const { aviso } = await searchParams;
  const supabase = await createClient();
  const { data: torneo } = await supabase
    .from("torneos")
    .select("*")
    .eq("id", id)
    .maybeSingle<Torneo>();

  if (!torneo) notFound();

  const updateTorneoWithId = updateTorneo.bind(null, id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold text-timba-navy-dark">Editar torneo</h1>
      <Aviso codigo={aviso} />

      <form key={JSON.stringify(torneo)} action={updateTorneoWithId} className={`${cardClass} flex flex-col gap-3`}>
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="nombre">Nombre</label>
          <input id="nombre" name="nombre" required defaultValue={torneo.nombre} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="fecha_inicio">Inicio</label>
            <input
              id="fecha_inicio"
              name="fecha_inicio"
              type="date"
              defaultValue={torneo.fecha_inicio ?? ""}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="fecha_fin">Fin</label>
            <input
              id="fecha_fin"
              name="fecha_fin"
              type="date"
              defaultValue={torneo.fecha_fin ?? ""}
              className={inputClass}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-black/70">
          <input type="checkbox" name="activo" defaultChecked={torneo.activo} className="h-4 w-4" />
          Marcar como torneo activo
        </label>
        <SubmitButton>Guardar cambios</SubmitButton>
      </form>

      {!torneo.activo && (
        <form action={guardarTabla.bind(null, id)} className={`${cardClass} flex flex-col gap-3`}>
          <p className="font-semibold text-timba-navy">Tabla de posiciones final</p>
          <p className="text-sm text-black/60">
            Pegá desde Excel una fila por equipo con estas columnas:{" "}
            <strong>Equipo, PJ, PG, PE, PP, GF, GC, Pts</strong>. Reemplaza la tabla que tenga guardada este
            torneo. La del torneo activo se actualiza sola desde la liga.
          </p>
          <textarea
            name="tabla"
            required
            rows={8}
            aria-label="Tabla de posiciones"
            placeholder={"LA TIMBA\t10\t7\t2\t1\t25\t9\t23"}
            className={`${inputClass} font-mono text-sm`}
          />
          <SubmitButton>Guardar tabla</SubmitButton>
        </form>
      )}
    </div>
  );
}
