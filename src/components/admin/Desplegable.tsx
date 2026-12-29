import { ChevronDown } from "lucide-react";
import { cardClass } from "@/lib/admin-ui";

/** Tarjeta que arranca cerrada, para que el listado quede arriba y no haya que bajar tanto. */
export function Desplegable({
  titulo,
  abierto = false,
  children,
}: {
  titulo: string;
  abierto?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={abierto} className={`${cardClass} group`}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-timba-navy [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown size={20} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
