import { SubmitButton } from "@/components/admin/SubmitButton";
import { inputClass, labelClass } from "@/lib/admin-ui";
import { RONDAS } from "@/lib/llaves";
import type { Llave } from "@/types/database";

/** Carga o corrige un cruce. Guardar en una ronda y lugar ya ocupados lo reemplaza. */
export function CruceForm({ action, cruce }: { action: (formData: FormData) => Promise<void>; cruce?: Llave }) {
  const id = cruce?.id ?? "nuevo";
  const equipos = [
    { letra: "a", titulo: "Equipo 1", nombre: cruce?.equipo_a, goles: cruce?.goles_a, penales: cruce?.penales_a },
    { letra: "b", titulo: "Equipo 2", nombre: cruce?.equipo_b, goles: cruce?.goles_b, penales: cruce?.penales_b },
  ];

  return (
    <form action={action} className="flex flex-col gap-3">
      {cruce ? (
        <>
          <input type="hidden" name="ronda" value={cruce.ronda} />
          <input type="hidden" name="lugar" value={cruce.lugar} />
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="ronda">Ronda</label>
            <select id="ronda" name="ronda" defaultValue="cuartos" className={inputClass}>
              {RONDAS.map((r) => (
                <option key={r.clave} value={r.clave}>{r.nombre}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor="lugar">Lugar (de arriba a abajo)</label>
            <select id="lugar" name="lugar" className={inputClass}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>{n}°</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {equipos.map((e) => (
        <div key={e.letra} className="grid grid-cols-[1fr_4rem_4rem] gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label className={labelClass} htmlFor={`${id}-equipo-${e.letra}`}>{e.titulo}</label>
            <input
              id={`${id}-equipo-${e.letra}`}
              name={`equipo_${e.letra}`}
              defaultValue={e.nombre ?? ""}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor={`${id}-goles-${e.letra}`}>Goles</label>
            <input
              id={`${id}-goles-${e.letra}`}
              name={`goles_${e.letra}`}
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={e.goles ?? ""}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className={labelClass} htmlFor={`${id}-penales-${e.letra}`}>Pen.</label>
            <input
              id={`${id}-penales-${e.letra}`}
              name={`penales_${e.letra}`}
              type="number"
              min={0}
              inputMode="numeric"
              defaultValue={e.penales ?? ""}
              className={inputClass}
            />
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-1">
        <label className={labelClass} htmlFor={`${id}-ganador`}>Quién pasó</label>
        <select id={`${id}-ganador`} name="ganador" defaultValue={cruce?.ganador ?? ""} className={inputClass}>
          <option value="">Según el resultado</option>
          <option value="a">Equipo 1 (no sé el resultado)</option>
          <option value="b">Equipo 2 (no sé el resultado)</option>
        </select>
      </div>
      <SubmitButton>{cruce ? "Guardar cambios" : "Agregar cruce"}</SubmitButton>
    </form>
  );
}
