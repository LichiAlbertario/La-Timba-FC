import { sinEmpezar } from "@/lib/torneos";
import type { Torneo } from "@/types/database";
import { FiltroSelect } from "./FiltroSelect";

export function TorneoFilter({ torneos, seleccionado }: { torneos: Torneo[]; seleccionado: string }) {
  return (
    <FiltroSelect
      param="torneo"
      etiqueta="Torneo"
      valor={seleccionado}
      opciones={[
        { valor: "", texto: "Todos los torneos" },
        ...torneos.filter((t) => !sinEmpezar(t)).map((t) => ({ valor: t.id, texto: t.nombre })),
      ]}
    />
  );
}
