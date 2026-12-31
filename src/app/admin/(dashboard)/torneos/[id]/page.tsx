import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Jugador, Llave, Premio, Torneo } from "@/types/database";
import { eliminarCruce, eliminarPremio, guardarCruce, guardarPremio, guardarTabla, updateTorneo } from "../actions";
import { Aviso } from "@/components/admin/Aviso";
import { ConfirmSubmitButton } from "@/components/admin/ConfirmSubmitButton";
import { CruceForm } from "@/components/admin/CruceForm";
import { Desplegable } from "@/components/admin/Desplegable";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { cardClass, dangerButtonClass, inputClass, labelClass } from "@/lib/admin-ui";
import { nombreCompleto } from "@/lib/format";
import { RONDAS } from "@/lib/llaves";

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
  const [{ data: torneo }, { data: llaves }, { data: premios }, { data: jugadores }] = await Promise.all([
    supabase.from("torneos").select("*").eq("id", id).maybeSingle<Torneo>(),
    supabase.from("llaves").select("*").eq("torneo_id", id).order("lugar").returns<Llave[]>(),
    supabase
      .from("premios")
      .select("id, torneo_id, premio, jugador:jugadores(id, nombre, apellido)")
      .eq("torneo_id", id)
      .order("created_at")
      .returns<Premio[]>(),
    supabase.from("jugadores").select("*").order("apellido").returns<Jugador[]>(),
  ]);

  if (!torneo) notFound();

  // En el orden del cuadro: primero octavos, al final la final.
  const cruces = RONDAS.flatMap((r) =>
    (llaves ?? []).filter((l) => l.ronda === r.clave).map((l) => ({ cruce: l, ronda: r.nombre })),
  );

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
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="resultado_final">Cómo terminó La Timba (opcional)</label>
          <input
            id="resultado_final"
            name="resultado_final"
            placeholder="Campeón, 2° puesto, Semifinal…"
            defaultValue={torneo.resultado_final ?? ""}
            className={inputClass}
          />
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

      <div className="flex flex-col gap-3">
        <h2 className="font-semibold text-timba-navy-dark">Llaves eliminatorias</h2>
        <p className="text-sm text-black/60">
          Para reducidos y copas. El que gana pasa solo a la ronda siguiente, y lo que no cargues se ve como
          &quot;A confirmar&quot;.
        </p>
        {cruces.map(({ cruce, ronda }) => (
          <Desplegable
            key={JSON.stringify(cruce)}
            titulo={`${ronda} ${cruce.lugar}: ${cruce.equipo_a ?? "?"} vs. ${cruce.equipo_b ?? "?"}`}
          >
            <CruceForm action={guardarCruce.bind(null, id)} cruce={cruce} />
            <form action={eliminarCruce.bind(null, id, cruce.id)} className="mt-3">
              <ConfirmSubmitButton confirmMessage="¿Eliminar este cruce?" className={dangerButtonClass}>
                Eliminar cruce
              </ConfirmSubmitButton>
            </form>
          </Desplegable>
        ))}
        <Desplegable titulo="Agregar un cruce">
          <CruceForm key={cruces.length} action={guardarCruce.bind(null, id)} />
        </Desplegable>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-semibold text-timba-navy-dark">Premios del plantel</h2>
        {(premios ?? []).map((p) => (
          <div key={p.id} className={`${cardClass} flex items-center justify-between gap-3`}>
            <p className="min-w-0 text-sm text-black/60">
              {p.premio}
              <span className="block font-semibold text-timba-navy-dark">{nombreCompleto(p.jugador)}</span>
            </p>
            <form action={eliminarPremio.bind(null, id, p.id)}>
              <ConfirmSubmitButton confirmMessage={`¿Eliminar "${p.premio}"?`} className={dangerButtonClass}>
                Eliminar
              </ConfirmSubmitButton>
            </form>
          </div>
        ))}
        <Desplegable titulo="Agregar un premio">
          <form key={premios?.length} action={guardarPremio.bind(null, id)} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="premio">Premio</label>
              <input id="premio" name="premio" required placeholder="Mejor jugador" className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelClass} htmlFor="premio-jugador">Jugador</label>
              <select id="premio-jugador" name="jugador_id" required defaultValue="" className={inputClass}>
                <option value="" disabled>Elegí un jugador</option>
                {(jugadores ?? []).map((j) => (
                  <option key={j.id} value={j.id}>{nombreCompleto(j)}</option>
                ))}
              </select>
            </div>
            <SubmitButton>Guardar premio</SubmitButton>
          </form>
        </Desplegable>
      </div>
    </div>
  );
}
