"use client";

import { useState } from "react";
import { inputClass, labelClass } from "@/lib/admin-ui";
import { MODALIDADES, modalidadDe, type Modalidad } from "@/lib/formacion";

const OTRO = "otro";

/** Elige Futbol 8 u 11 y despues un esquema de esa modalidad (o uno escrito a mano). */
export function EsquemaSelect({ inicial }: { inicial?: string }) {
  const [modalidad, setModalidad] = useState<Modalidad>((inicial && modalidadDe(inicial)) || "f11");
  const { esquemas, jugadoresDeCampo } = MODALIDADES[modalidad];
  const [esquema, setEsquema] = useState(
    !inicial ? esquemas[0] : esquemas.includes(inicial) ? inicial : OTRO,
  );

  return (
    <>
      <fieldset className="flex flex-col gap-1">
        <legend className={`${labelClass} mb-1`}>Modalidad</legend>
        <div className="flex gap-2">
          {(Object.keys(MODALIDADES) as Modalidad[]).map((m) => (
            <label
              key={m}
              className="cursor-pointer rounded-lg border border-black/10 px-4 py-2.5 font-medium text-timba-navy-dark transition has-checked:border-timba-navy has-checked:bg-timba-navy has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-timba-blue"
            >
              <input
                type="radio"
                name="modalidad"
                value={m}
                checked={modalidad === m}
                onChange={() => {
                  setModalidad(m);
                  setEsquema(MODALIDADES[m].esquemas[0]);
                }}
                className="sr-only"
              />
              {MODALIDADES[m].nombre}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label className={labelClass} htmlFor="esquema">
          Esquema
        </label>
        <select
          id="esquema"
          name={esquema === OTRO ? undefined : "esquema"}
          value={esquema}
          onChange={(e) => setEsquema(e.target.value)}
          className={inputClass}
        >
          {esquemas.map((e) => (
            <option key={e}>{e}</option>
          ))}
          <option value={OTRO}>Otro…</option>
        </select>
      </div>

      {esquema === OTRO && (
        <div className="flex flex-col gap-1">
          <label className={labelClass} htmlFor="esquema_otro">
            Escribilo (tiene que sumar {jugadoresDeCampo})
          </label>
          <input
            id="esquema_otro"
            name="esquema"
            required
            defaultValue={inicial && modalidadDe(inicial) === modalidad ? inicial : ""}
            pattern="[1-9](-[1-9])+"
            title="Números separados por guiones, sin contar al arquero"
            className={inputClass}
          />
        </div>
      )}
    </>
  );
}
