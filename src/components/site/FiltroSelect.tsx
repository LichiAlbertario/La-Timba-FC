"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/** Select que guarda su valor en la URL, sin pisar los demas filtros de la pagina. */
export function FiltroSelect({
  param,
  etiqueta,
  valor,
  opciones,
}: {
  param: string;
  etiqueta: string;
  valor: string;
  opciones: { valor: string; texto: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pendiente, startTransition] = useTransition();

  return (
    <select
      aria-label={etiqueta}
      value={valor}
      onChange={(e) => {
        const params = new URLSearchParams(searchParams);
        if (e.target.value) params.set(param, e.target.value);
        else params.delete(param);
        const query = params.toString();
        startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
      }}
      className={`max-w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-sm text-timba-navy-dark transition hover:border-timba-blue ${
        pendiente ? "opacity-50" : ""
      }`}
    >
      {opciones.map((o) => (
        <option key={o.valor} value={o.valor}>
          {o.texto}
        </option>
      ))}
    </select>
  );
}
